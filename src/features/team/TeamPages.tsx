import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROLE_LABELS } from '@/config/constants';
import { db } from '@/database/db';
import { calculateTargetAchievementPct } from '@/services/business/calculations';
import type { Agent, Employee, SalesTarget } from '@/types/models';
import { formatINR, formatINRCompact } from '@/utils/money';

export function EmployeesPage() {
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];

  const enriched = useMemo(
    () =>
      employees.map((e) => {
        const assignedLeads = leads.filter((l) => l.assignedEmployeeId === e.id).length;
        const achieved = bookings
          .filter((b) => b.assignedEmployeeId === e.id && b.status !== 'Cancelled')
          .reduce((s, b) => s + b.finalValuePaise, 0);
        return { ...e, assignedLeads, achievedPaise: achieved };
      }),
    [employees, leads, bookings]
  );

  type Row = Employee & { assignedLeads: number; achievedPaise: number };
  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { accessorKey: 'employeeCode', header: 'ID' },
      { accessorKey: 'name', header: 'Name', cell: ({ row }) => <span className="font-semibold">{row.original.name}</span> },
      { accessorKey: 'role', header: 'Role', cell: ({ row }) => ROLE_LABELS[row.original.role] },
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'phone', header: 'Mobile' },
      { accessorKey: 'territory', header: 'Territory' },
      { accessorKey: 'assignedLeads', header: 'Leads' },
      { accessorKey: 'monthlySalesTargetPaise', header: 'Monthly Target', cell: ({ row }) => <span className="tabular-nums">{formatINRCompact(row.original.monthlySalesTargetPaise)}</span> },
      { accessorKey: 'achievedPaise', header: 'Achieved', cell: ({ row }) => <span className="tabular-nums font-bold text-[var(--primary)]">{formatINRCompact(row.original.achievedPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    []
  );

  return (
    <div>
      <PageHeader title="Employees & Sales Team" subtitle="Staff directory, territories, targets & assigned pipelines" breadcrumbs={[{ label: 'Team' }, { label: 'Employees' }]} />
      <DataTable data={enriched} columns={columns} searchPlaceholder="Search employee name, role..." />
    </div>
  );
}

export function AgentsPage() {
  const agents = useLiveQuery(() => db.agents.toArray(), []) ?? [];
  const commissions = useLiveQuery(() => db.commissions.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];

  const enriched = useMemo(
    () =>
      agents.map((a) => {
        const linkedBkg = bookings.filter((b) => b.agentId === a.id && b.status !== 'Cancelled');
        const linkedCom = commissions.filter((c) => c.agentId === a.id && c.status !== 'Reversed');
        return {
          ...a,
          bookingsCount: linkedBkg.length,
          totalValuePaise: linkedBkg.reduce((s, b) => s + b.finalValuePaise, 0),
          commEarnedPaise: linkedCom.reduce((s, c) => s + c.amountPaise, 0),
          commPaidPaise: linkedCom.reduce((s, c) => s + c.paidAmountPaise, 0),
        };
      }),
    [agents, commissions, bookings]
  );

  type Row = Agent & { bookingsCount: number; totalValuePaise: number; commEarnedPaise: number; commPaidPaise: number };
  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Agent ID' },
      {
        accessorKey: 'name',
        header: 'Agent / Broker',
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.name}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">{row.original.companyName ?? row.original.agentType}</div>
          </div>
        ),
      },
      { accessorKey: 'territory', header: 'Territory' },
      { accessorKey: 'phone', header: 'Mobile' },
      { accessorKey: 'commissionPct', header: 'Rate %', cell: ({ row }) => `${row.original.commissionPct}%` },
      { accessorKey: 'bookingsCount', header: 'Bookings' },
      { accessorKey: 'totalValuePaise', header: 'Sales Value', cell: ({ row }) => <span className="tabular-nums">{formatINRCompact(row.original.totalValuePaise)}</span> },
      { accessorKey: 'commEarnedPaise', header: 'Earned', cell: ({ row }) => <span className="tabular-nums font-bold">{formatINR(row.original.commEarnedPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    []
  );

  return (
    <div>
      <PageHeader title="Agents & Brokers" subtitle="Channel partners, external brokers, agreements & commission tracking" breadcrumbs={[{ label: 'Team' }, { label: 'Agents & Brokers' }]} />
      <DataTable data={enriched} columns={columns} />
    </div>
  );
}

export function TeamsPage() {
  const teams = useLiveQuery(() => db.teams.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);

  return (
    <div>
      <PageHeader title="Sales Teams" subtitle="Branch-level teams, territories & monthly revenue targets" breadcrumbs={[{ label: 'Team' }, { label: 'Teams' }]} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {teams.map((t) => (
          <div key={t.id} className="crm-card p-4 space-y-2">
            <div className="flex items-start justify-between">
              <h3 className="font-bold text-sm">{t.name}</h3>
              <StatusBadge status={t.status} />
            </div>
            <div className="text-xs text-[var(--text-secondary)]">Leader: <strong className="text-[var(--text-primary)]">{empMap.get(t.leaderId) ?? '—'}</strong></div>
            <div className="text-xs text-[var(--text-secondary)]">Territory: {t.territory}</div>
            <div className="text-xs text-[var(--text-secondary)]">Members: {t.memberIds.length}</div>
            <div className="pt-2 border-t border-[var(--border)] flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Monthly Target</span>
              <strong className="tabular-nums text-[var(--primary)]">{formatINRCompact(t.monthlyTargetPaise)}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TargetsPage() {
  const targets = useLiveQuery(() => db.targets.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];

  const enriched = useMemo(
    () =>
      targets.map((t) => {
        const achieved = bookings
          .filter((b) => b.assignedEmployeeId === t.assigneeId && b.status !== 'Cancelled')
          .reduce((s, b) => s + b.finalValuePaise, 0);
        return {
          ...t,
          achievedPaise: achieved,
          pct: calculateTargetAchievementPct(achieved, t.salesValueTargetPaise),
        };
      }),
    [targets, bookings]
  );

  type Row = SalesTarget & { achievedPaise: number; pct: number };
  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { accessorKey: 'assigneeName', header: 'Assignee', cell: ({ row }) => <span className="font-semibold">{row.original.assigneeName}</span> },
      { accessorKey: 'periodLabel', header: 'Period' },
      { accessorKey: 'salesValueTargetPaise', header: 'Sales Target', cell: ({ row }) => <span className="tabular-nums">{formatINRCompact(row.original.salesValueTargetPaise)}</span> },
      { accessorKey: 'achievedPaise', header: 'Achieved', cell: ({ row }) => <span className="tabular-nums font-bold text-[var(--primary)]">{formatINRCompact(row.original.achievedPaise)}</span> },
      {
        accessorKey: 'pct',
        header: 'Achievement %',
        cell: ({ row }) => (
          <div className="flex items-center gap-2 tabular-nums">
            <div className="h-2 w-20 rounded-full bg-[var(--border)] overflow-hidden">
              <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.min(100, row.original.pct)}%` }} />
            </div>
            <span className="font-bold text-xs">{row.original.pct}%</span>
          </div>
        ),
      },
      { accessorKey: 'bookingTarget', header: 'Booking Target' },
      { accessorKey: 'siteVisitTarget', header: 'Visit Target' },
    ],
    []
  );

  return (
    <div>
      <PageHeader title="Sales Targets & Performance" subtitle="Live achievement calculated from stored confirmed bookings" breadcrumbs={[{ label: 'Team' }, { label: 'Targets' }]} />
      <DataTable data={enriched} columns={columns} />
    </div>
  );
}
