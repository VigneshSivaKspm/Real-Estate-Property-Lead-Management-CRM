import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Flame, Kanban, Plus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LEAD_SOURCES, LEAD_STAGES } from '@/config/constants';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { Lead } from '@/types/models';
import { formatDate, nowISO } from '@/utils/format';
import { formatINRCompact } from '@/utils/money';

export function LeadsPage({ lostOnly = false, assignmentsView = false }: { lostOnly?: boolean; assignmentsView?: boolean }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);

  const [stageFilter, setStageFilter] = useState(searchParams.get('stage') ?? 'ALL');
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') ?? 'ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [assignTargetId, setAssignTargetId] = useState('emp-006');

  const allLeads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);

  const filtered = useMemo(() => {
    return allLeads.filter((l) => {
      if (activeBranchId !== 'ALL' && l.branchId !== activeBranchId) return false;
      if (lostOnly) return l.stage === 'Lost';
      if (stageFilter !== 'ALL' && l.stage !== stageFilter) return false;
      if (priorityFilter !== 'ALL' && l.priority !== priorityFilter) return false;
      if (sourceFilter !== 'ALL' && l.source !== sourceFilter) return false;
      return true;
    });
  }, [allLeads, activeBranchId, lostOnly, stageFilter, priorityFilter, sourceFilter]);

  const handleBulkAssign = async (rows: Lead[], clear: () => void) => {
    await Promise.all(rows.map((r) => db.leads.update(r.id, { assignedEmployeeId: assignTargetId, updatedAt: nowISO() })));
    const empName = empMap.get(assignTargetId) ?? 'Executive';
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'LEAD_BULK_ASSIGNED',
      entityType: 'lead',
      entityId: rows[0]?.id ?? '',
      entityRef: `${rows.length} leads`,
      description: `Assigned ${rows.length} lead(s) to ${empName}`,
    });
    toast.success(`Assigned ${rows.length} lead(s) to ${empName}`);
    clear();
  };

  const handleReopenLost = async (rows: Lead[], clear: () => void) => {
    await Promise.all(rows.map((r) => db.leads.update(r.id, { stage: 'Contacted', lostReason: undefined, updatedAt: nowISO() })));
    toast.success(`Reopened ${rows.length} lead(s)`);
    clear();
  };

  const columns = useMemo<ColumnDef<Lead, unknown>[]>(
    () => [
      {
        accessorKey: 'fullName',
        header: 'Lead',
        cell: ({ row }) => {
          const l = row.original;
          return (
            <div className="min-w-[170px]">
              <div className="font-semibold text-[var(--text-primary)]">{l.fullName}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">{l.refNo} • {l.phone}</div>
            </div>
          );
        },
      },
      { accessorKey: 'source', header: 'Source' },
      {
        id: 'requirement',
        header: 'Requirement',
        accessorFn: (r) => `${r.requirementType} ${r.preferredCategory}`,
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.requirementType} • {row.original.preferredCategory}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">{row.original.preferredLocations.join(', ')}</div>
          </div>
        ),
      },
      {
        accessorKey: 'maxBudgetPaise',
        header: 'Budget',
        cell: ({ row }) => (
          <span className="tabular-nums font-medium whitespace-nowrap">
            {formatINRCompact(row.original.minBudgetPaise)} – {formatINRCompact(row.original.maxBudgetPaise)}
          </span>
        ),
      },
      {
        accessorKey: 'stage',
        header: 'Stage',
        cell: ({ row }) => <StatusBadge status={row.original.stage} />,
      },
      {
        accessorKey: 'priority',
        header: 'Priority',
        cell: ({ row }) => <StatusBadge status={row.original.priority} />,
      },
      {
        accessorKey: 'leadScore',
        header: 'Score',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 tabular-nums">
            <div className="h-1.5 w-10 rounded-full bg-[var(--border)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--primary)]"
                style={{ width: `${row.original.leadScore}%` }}
              />
            </div>
            <span className="text-[11px] font-bold">{row.original.leadScore}</span>
          </div>
        ),
      },
      {
        id: 'executive',
        header: 'Assigned To',
        accessorFn: (r) => empMap.get(r.assignedEmployeeId) ?? 'Unassigned',
      },
      {
        accessorKey: 'nextFollowUpDate',
        header: 'Next Follow-up',
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs">
            {row.original.nextFollowUpDate ? formatDate(row.original.nextFollowUpDate) : '—'}
          </span>
        ),
      },
      ...(lostOnly
        ? [{ accessorKey: 'lostReason', header: 'Loss Reason' } as ColumnDef<Lead, unknown>]
        : []),
    ],
    [empMap, lostOnly]
  );

  return (
    <div>
      <PageHeader
        title={lostOnly ? 'Lost Leads' : assignmentsView ? 'Lead Assignments' : 'Lead Management'}
        subtitle={`${filtered.length} enquiries • Rule-based scoring & duplicate mobile detection`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Leads', to: '/leads' },
          ...(lostOnly ? [{ label: 'Lost' }] : assignmentsView ? [{ label: 'Assignments' }] : []),
        ]}
        actions={
          <>
            <Link to="/leads/pipeline" className="crm-btn crm-btn-secondary">
              <Kanban className="h-3.5 w-3.5" /> Pipeline Board
            </Link>
            <Link to="/leads/new" className="crm-btn crm-btn-primary">
              <Plus className="h-3.5 w-3.5" /> New Lead
            </Link>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {!lostOnly && (
          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="crm-input w-auto py-1.5 text-xs">
            <option value="ALL">All Stages</option>
            {LEAD_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="crm-input w-auto py-1.5 text-xs">
          <option value="ALL">All Priorities</option>
          <option value="Hot">Hot</option>
          <option value="Warm">Warm</option>
          <option value="Cold">Cold</option>
        </select>
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="crm-input w-auto py-1.5 text-xs">
          <option value="ALL">All Sources</option>
          {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button
          type="button"
          onClick={() => setPriorityFilter(priorityFilter === 'Hot' ? 'ALL' : 'Hot')}
          className={`crm-btn py-1.5 text-xs ${priorityFilter === 'Hot' ? 'crm-btn-accent' : 'crm-btn-secondary'}`}
        >
          <Flame className="h-3.5 w-3.5" /> Hot Only
        </button>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search name, phone, lead ref..."
        onRowClick={(r) => navigate(`/leads/${r.id}`)}
        exportFilename="leo-leads"
        exportColumns={[
          { header: 'Lead ID', key: 'refNo', width: 15 },
          { header: 'Name', key: 'fullName', width: 24 },
          { header: 'Phone', key: 'phone', width: 15 },
          { header: 'Source', key: 'source', width: 18 },
          { header: 'Stage', key: 'stage', width: 20 },
          { header: 'Priority', key: 'priority', width: 10 },
          { header: 'Score', key: 'leadScore', width: 10 },
          { header: 'Max Budget (INR)', key: 'budget', width: 16 },
        ]}
        mapExportRow={(l) => ({
          refNo: l.refNo,
          fullName: l.fullName,
          phone: l.phone,
          source: l.source,
          stage: l.stage,
          priority: l.priority,
          leadScore: l.leadScore,
          budget: l.maxBudgetPaise / 100,
        })}
        bulkActions={(rows, clear) => (
          <>
            {lostOnly ? (
              <button
                type="button"
                onClick={() => handleReopenLost(rows, clear)}
                className="inline-flex items-center gap-1 rounded bg-[var(--success)] px-2 py-0.5 text-[11px] font-semibold text-white"
              >
                <RotateCcw className="h-3 w-3" /> Reopen
              </button>
            ) : (
              <>
                <select
                  value={assignTargetId}
                  onChange={(e) => setAssignTargetId(e.target.value)}
                  className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[11px]"
                >
                  {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => handleBulkAssign(rows, clear)}
                  className="rounded bg-[var(--primary)] px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  Assign
                </button>
              </>
            )}
          </>
        )}
      />
    </div>
  );
}
