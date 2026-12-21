import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { FOLLOW_UP_OUTCOMES, FOLLOW_UP_TYPES } from '@/config/constants';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { FollowUp } from '@/types/models';
import { createId, formatDate, nowISO, todayISO } from '@/utils/format';

export function FollowUpsPage() {
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [tab, setTab] = useState<'all' | 'today' | 'overdue' | 'upcoming' | 'completed'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [completeModal, setCompleteModal] = useState<FollowUp | null>(null);
  const [outcome, setOutcome] = useState<string>(FOLLOW_UP_OUTCOMES[0]);

  const [leadId, setLeadId] = useState('');
  const [type, setType] = useState<FollowUp['type']>('Phone call');
  const [scheduledDate, setScheduledDate] = useState(todayISO());
  const [scheduledTime, setScheduledTime] = useState('10:30');
  const [subject, setSubject] = useState('');

  const followUps = useLiveQuery(() => db.followUps.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const today = todayISO();

  const filtered = useMemo(() => {
    return followUps.filter((f) => {
      if (tab === 'today') return f.scheduledDate === today && f.status !== 'Completed';
      if (tab === 'overdue') return f.status === 'Overdue' || (f.scheduledDate < today && f.status === 'Pending');
      if (tab === 'upcoming') return f.scheduledDate > today && f.status === 'Pending';
      if (tab === 'completed') return f.status === 'Completed';
      return true;
    });
  }, [followUps, tab, today]);

  const handleCreate = async () => {
    const lead = leads.find((l) => l.id === leadId) ?? leads[0];
    if (!lead || !subject.trim()) {
      toast.error('Please select a lead and enter a subject');
      return;
    }
    const refNo = await nextRefNumber('FUP');
    const ts = nowISO();
    await db.followUps.add({
      id: createId(),
      refNo,
      leadId: lead.id,
      contactName: lead.fullName,
      contactPhone: lead.phone,
      type,
      assignedEmployeeId: lead.assignedEmployeeId || activeUserId,
      branchId: lead.branchId,
      scheduledDate,
      scheduledTime,
      priority: lead.priority,
      status: 'Pending',
      subject: subject.trim(),
      reminderEnabled: true,
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    toast.success(`Follow-up ${refNo} scheduled`);
    setSubject('');
    setModalOpen(false);
  };

  const handleComplete = async () => {
    if (!completeModal) return;
    const ts = nowISO();
    await db.followUps.update(completeModal.id, {
      status: 'Completed',
      outcome,
      completedAt: ts,
      updatedAt: ts,
    });
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'FOLLOWUP_COMPLETED',
      entityType: 'followup',
      entityId: completeModal.id,
      entityRef: completeModal.refNo,
      description: `Completed follow-up ${completeModal.refNo} with outcome: ${outcome}`,
    });
    setCompleteModal(null);
    toast.success('Follow-up marked completed');
  };

  const columns = useMemo<ColumnDef<FollowUp, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'ID' },
      {
        accessorKey: 'contactName',
        header: 'Lead / Customer',
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.contactName}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">{row.original.contactPhone}</div>
          </div>
        ),
      },
      { accessorKey: 'type', header: 'Type' },
      { accessorKey: 'subject', header: 'Subject', cell: ({ row }) => <span className="max-w-[220px] truncate block">{row.original.subject}</span> },
      {
        accessorKey: 'scheduledDate',
        header: 'Scheduled',
        cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.scheduledDate)} • {row.original.scheduledTime}</span>,
      },
      { id: 'exec', header: 'Assigned', accessorFn: (r) => empMap.get(r.assignedEmployeeId) ?? '—' },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: 'outcome', header: 'Outcome', cell: ({ row }) => row.original.outcome ?? '—' },
      {
        id: 'act',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status !== 'Completed' ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCompleteModal(row.original);
              }}
              className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]"
            >
              <Check className="h-3 w-3" /> Complete
            </button>
          ) : null,
      },
    ],
    [empMap]
  );

  return (
    <div>
      <PageHeader
        title="Follow-up Management"
        subtitle="Track scheduled calls, WhatsApp reminders, meetings, and outcomes (no automated external messaging)"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Follow-ups' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Schedule Follow-up
          </button>
        }
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        {(['all', 'today', 'overdue', 'upcoming', 'completed'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`crm-btn py-1.5 text-xs capitalize ${tab === t ? 'crm-btn-primary' : 'crm-btn-secondary'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <DataTable data={filtered} columns={columns} searchPlaceholder="Search contact, subject..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Follow-up"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleCreate} className="crm-btn crm-btn-primary">Schedule</button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="crm-label">Lead *</label>
            <select value={leadId} onChange={(e) => setLeadId(e.target.value)} className="crm-input">
              {leads.map((l) => <option key={l.id} value={l.id}>{l.fullName} ({l.phone})</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Follow-up Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as FollowUp['type'])} className="crm-input">
              {FOLLOW_UP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Date</label>
            <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Time</label>
            <input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="crm-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="crm-label">Subject *</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="crm-input" placeholder="e.g. Confirm price quote & visit slot" />
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(completeModal)}
        onClose={() => setCompleteModal(null)}
        title="Complete Follow-up"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setCompleteModal(null)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleComplete} className="crm-btn crm-btn-primary">Mark Completed</button>
          </>
        }
      >
        <label className="crm-label">Outcome</label>
        <select value={outcome} onChange={(e) => setOutcome(e.target.value)} className="crm-input">
          {FOLLOW_UP_OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </Modal>
    </div>
  );
}
