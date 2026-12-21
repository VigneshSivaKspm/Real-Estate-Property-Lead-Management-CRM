import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { SiteVisit } from '@/types/models';
import { createId, formatDate, nowISO, todayISO } from '@/utils/format';

export function SiteVisitsPage() {
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [feedbackVisit, setFeedbackVisit] = useState<SiteVisit | null>(null);
  const [interestLevel, setInterestLevel] = useState<'High' | 'Medium' | 'Low' | 'Not interested'>('High');
  const [rating, setRating] = useState(4);
  const [feedbackNotes, setFeedbackNotes] = useState('');

  const [leadId, setLeadId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [visitDate, setVisitDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('10:30');
  const [visitorsCount, setVisitorsCount] = useState(2);

  const visits = useLiveQuery(() => db.siteVisits.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p])), [properties]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);

  const filtered = useMemo(
    () => visits.filter((v) => statusFilter === 'ALL' || v.status === statusFilter),
    [visits, statusFilter]
  );

  const handleSchedule = async () => {
    const lead = leads.find((l) => l.id === leadId) ?? leads[0];
    const prop = properties.find((p) => p.id === propertyId) ?? properties[0];
    if (!lead || !prop) return;
    const refNo = await nextRefNumber('VIS');
    const ts = nowISO();
    await db.siteVisits.add({
      id: createId(),
      refNo,
      leadId: lead.id,
      visitorName: lead.fullName,
      visitorPhone: lead.phone,
      propertyId: prop.id,
      projectId: prop.projectId,
      assignedEmployeeId: lead.assignedEmployeeId || activeUserId,
      coordinatorId: 'emp-012',
      branchId: prop.branchId,
      visitDate,
      startTime,
      endTime: '11:30',
      meetingLocation: `${prop.areaName}, ${prop.city}`,
      visitorsCount,
      transportRequired: false,
      status: 'Scheduled',
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    await db.leads.update(lead.id, { stage: 'Site visit scheduled', updatedAt: ts });
    toast.success(`Site visit ${refNo} scheduled`);
    setModalOpen(false);
  };

  const handleSaveFeedback = async () => {
    if (!feedbackVisit) return;
    const ts = nowISO();
    await db.siteVisits.update(feedbackVisit.id, {
      status: 'Completed',
      feedback: {
        interestLevel,
        rating,
        executiveNotes: feedbackNotes,
        recordedAt: ts,
      },
      updatedAt: ts,
    });
    if (feedbackVisit.leadId) {
      await db.leads.update(feedbackVisit.leadId, { stage: 'Site visit completed', updatedAt: ts });
    }
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'SITE_VISIT_COMPLETED',
      entityType: 'site_visit',
      entityId: feedbackVisit.id,
      entityRef: feedbackVisit.refNo,
      description: `Completed visit ${feedbackVisit.refNo} (${interestLevel} interest, ${rating}/5)`,
    });
    toast.success('Site visit completed & feedback recorded');
    setFeedbackVisit(null);
    setFeedbackNotes('');
  };

  const columns = useMemo<ColumnDef<SiteVisit, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Visit ID' },
      {
        accessorKey: 'visitorName',
        header: 'Customer / Lead',
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.visitorName}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">{row.original.visitorPhone}</div>
          </div>
        ),
      },
      {
        id: 'property',
        header: 'Property',
        accessorFn: (r) => propMap.get(r.propertyId)?.title ?? '—',
        cell: ({ row }) => <span className="max-w-[200px] truncate block">{propMap.get(row.original.propertyId)?.title ?? '—'}</span>,
      },
      {
        accessorKey: 'visitDate',
        header: 'Date & Time',
        cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.visitDate)} • {row.original.startTime}</span>,
      },
      { accessorKey: 'visitorsCount', header: 'Visitors' },
      { id: 'exec', header: 'Assigned', accessorFn: (r) => empMap.get(r.assignedEmployeeId) ?? '—' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'fb',
        header: 'Interest',
        cell: ({ row }) => row.original.feedback?.interestLevel ?? '—',
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status !== 'Completed' && row.original.status !== 'Cancelled' ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setFeedbackVisit(row.original);
              }}
              className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]"
            >
              <CheckCircle2 className="h-3 w-3" /> Complete
            </button>
          ) : null,
      },
    ],
    [propMap, empMap]
  );

  return (
    <div>
      <PageHeader
        title="Site Visit Management"
        subtitle="Schedule property tours, record attendance & capture customer feedback"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Site Visits' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Schedule Site Visit
          </button>
        }
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        {['ALL', 'Scheduled', 'Confirmed', 'Completed', 'Cancelled'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`crm-btn py-1.5 text-xs ${statusFilter === s ? 'crm-btn-primary' : 'crm-btn-secondary'}`}
          >
            {s === 'ALL' ? 'All Visits' : s}
          </button>
        ))}
      </div>

      <DataTable data={filtered} columns={columns} searchPlaceholder="Search visitor, property..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Site Visit"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleSchedule} className="crm-btn crm-btn-primary">Schedule Visit</button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="crm-label">Lead / Customer</label>
            <select value={leadId} onChange={(e) => setLeadId(e.target.value)} className="crm-input">
              {leads.map((l) => <option key={l.id} value={l.id}>{l.fullName} ({l.phone})</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="crm-label">Property</label>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="crm-input">
              {properties.filter((p) => p.status !== 'Archived').map((p) => <option key={p.id} value={p.id}>{p.title} ({p.city})</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Visit Date</label>
            <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Start Time</label>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Visitors Count</label>
            <input type="number" min={1} value={visitorsCount} onChange={(e) => setVisitorsCount(Number(e.target.value))} className="crm-input" />
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(feedbackVisit)}
        onClose={() => setFeedbackVisit(null)}
        title={`Record Visit Feedback — ${feedbackVisit?.refNo ?? ''}`}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setFeedbackVisit(null)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleSaveFeedback} className="crm-btn crm-btn-primary">Complete Visit</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="crm-label">Customer Interest Level</label>
            <select value={interestLevel} onChange={(e) => setInterestLevel(e.target.value as typeof interestLevel)} className="crm-input">
              {['High', 'Medium', 'Low', 'Not interested'].map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Property Rating (1–5)</label>
            <input type="number" min={1} max={5} value={rating} onChange={(e) => setRating(Number(e.target.value))} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Executive Notes</label>
            <textarea value={feedbackNotes} onChange={(e) => setFeedbackNotes(e.target.value)} rows={3} className="crm-input" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
