import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '@/config/constants';
import { db, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { Commission, Expense, Installment, PaymentMethod, Refund } from '@/types/models';
import { createId, formatDate, nowISO, todayISO } from '@/utils/format';
import { formatINR, rupeesToPaise } from '@/utils/money';

export function InstallmentsPage({ overdueOnly = false }: { overdueOnly?: boolean }) {
  const installments = useLiveQuery(() => db.installments.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const bkgMap = useMemo(() => new Map(bookings.map((b) => [b.id, b.refNo])), [bookings]);
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers]);

  const rows = useMemo(
    () => (overdueOnly ? installments.filter((i) => i.status === 'Overdue' || (i.status === 'Partially paid' && i.dueDate < todayISO())) : installments),
    [installments, overdueOnly]
  );

  const columns = useMemo<ColumnDef<Installment, unknown>[]>(
    () => [
      { id: 'bkg', header: 'Booking', accessorFn: (r) => bkgMap.get(r.bookingId) ?? '—' },
      { id: 'cust', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
      { accessorKey: 'name', header: 'Installment' },
      { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
      { accessorKey: 'dueAmountPaise', header: 'Due Amount', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.dueAmountPaise)}</span> },
      { accessorKey: 'paidAmountPaise', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-[var(--success)]">{formatINR(row.original.paidAmountPaise)}</span> },
      {
        id: 'rem',
        header: 'Remaining',
        cell: ({ row }) => (
          <span className="tabular-nums font-bold text-[var(--warning)]">
            {formatINR(Math.max(0, row.original.dueAmountPaise - row.original.paidAmountPaise))}
          </span>
        ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [bkgMap, custMap]
  );

  return (
    <div>
      <PageHeader
        title={overdueOnly ? 'Outstanding & Overdue Payments' : 'Installment Plans'}
        subtitle="Reconciled payment schedules linked to confirmed bookings"
        breadcrumbs={[{ label: 'Finance', to: '/finance' }, { label: overdueOnly ? 'Outstanding' : 'Installments' }]}
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search booking, customer..." />
    </div>
  );
}

export function RefundsPage() {
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers]);

  const columns = useMemo<ColumnDef<Refund, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Refund #' },
      { id: 'cust', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
      { accessorKey: 'reason', header: 'Reason' },
      { accessorKey: 'refundDate', header: 'Date', cell: ({ row }) => formatDate(row.original.refundDate) },
      { accessorKey: 'cancellationChargePaise', header: 'Charges', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.cancellationChargePaise)}</span> },
      { accessorKey: 'amountPaise', header: 'Refund Amount', cell: ({ row }) => <span className="tabular-nums font-bold text-[var(--danger)]">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [custMap]
  );

  return (
    <div>
      <PageHeader
        title="Refunds"
        subtitle="Cancellation refunds & adjustments (demo records — no external transfer initiated)"
        breadcrumbs={[{ label: 'Finance', to: '/finance' }, { label: 'Refunds' }]}
      />
      <DataTable data={refunds} columns={columns} />
    </div>
  );
}

export function ExpensesPage() {
  const activeUserId = useAppStore((s) => s.activeUserId);
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState<Expense['category']>('Marketing');
  const [description, setDescription] = useState('');
  const [amountRupees, setAmountRupees] = useState(15000);
  const [method, setMethod] = useState<PaymentMethod>('Bank transfer');

  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];

  const handleAdd = async () => {
    if (!description.trim() || amountRupees <= 0) {
      toast.error('Description and positive amount are required');
      return;
    }
    const refNo = await nextRefNumber('EXP');
    const ts = nowISO();
    await db.expenses.add({
      id: createId(),
      refNo,
      expenseDate: todayISO(),
      category,
      description: description.trim(),
      amountPaise: rupeesToPaise(amountRupees),
      method,
      recordedById: activeUserId,
      branchId: 'br-salem',
      status: 'Pending approval',
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    toast.success(`Expense ${refNo} added`);
    setDescription('');
    setModalOpen(false);
  };

  const columns = useMemo<ColumnDef<Expense, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Expense ID' },
      { accessorKey: 'expenseDate', header: 'Date', cell: ({ row }) => formatDate(row.original.expenseDate) },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'description', header: 'Description' },
      { accessorKey: 'vendor', header: 'Vendor', cell: ({ row }) => row.original.vendor ?? '—' },
      { accessorKey: 'method', header: 'Method' },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-bold">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'act',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'Pending approval' ? (
            <button
              type="button"
              onClick={async () => {
                await db.expenses.update(row.original.id, { status: 'Approved', approvedBy: activeUserId });
                toast.success(`Approved ${row.original.refNo}`);
              }}
              className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]"
            >
              <Check className="h-3 w-3" /> Approve
            </button>
          ) : null,
      },
    ],
    [activeUserId]
  );

  return (
    <div>
      <PageHeader
        title="Business Expenses"
        subtitle="Track operational, marketing, travel & project expenses with approval workflow"
        breadcrumbs={[{ label: 'Finance', to: '/finance' }, { label: 'Expenses' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Add Expense
          </button>
        }
      />
      <DataTable data={expenses} columns={columns} searchPlaceholder="Search expense..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Business Expense"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleAdd} className="crm-btn crm-btn-primary">Save Expense</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="crm-label">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as Expense['category'])} className="crm-input">
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Description *</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Amount (₹)</label>
            <input type="number" value={amountRupees} onChange={(e) => setAmountRupees(Number(e.target.value))} className="crm-input tabular-nums" />
          </div>
          <div>
            <label className="crm-label">Method</label>
            <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="crm-input">
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function CommissionsPage() {
  const commissions = useLiveQuery(() => db.commissions.toArray(), []) ?? [];
  const agents = useLiveQuery(() => db.agents.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const agentMap = useMemo(() => new Map(agents.map((a) => [a.id, a.name])), [agents]);
  const bkgMap = useMemo(() => new Map(bookings.map((b) => [b.id, b.refNo])), [bookings]);

  const columns = useMemo<ColumnDef<Commission, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'ID' },
      { id: 'agent', header: 'Agent / Broker', accessorFn: (r) => agentMap.get(r.agentId) ?? '—' },
      { id: 'bkg', header: 'Booking', accessorFn: (r) => bkgMap.get(r.bookingId) ?? '—' },
      { accessorKey: 'eligibleBasePaise', header: 'Eligible Base', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.eligibleBasePaise)}</span> },
      { accessorKey: 'ratePct', header: 'Rate', cell: ({ row }) => `${row.original.ratePct}%` },
      { accessorKey: 'amountPaise', header: 'Commission', cell: ({ row }) => <span className="tabular-nums font-bold">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'paidAmountPaise', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-[var(--success)]">{formatINR(row.original.paidAmountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'act',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'Eligible' || row.original.status === 'Approved' ? (
            <button
              type="button"
              onClick={async () => {
                await db.commissions.update(row.original.id, {
                  status: 'Paid',
                  paidAmountPaise: row.original.amountPaise,
                  updatedAt: nowISO(),
                });
                toast.success(`Marked commission ${row.original.refNo} as Paid`);
              }}
              className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]"
            >
              Pay
            </button>
          ) : null,
      },
    ],
    [agentMap, bkgMap]
  );

  return (
    <div>
      <PageHeader
        title="Agent Commissions"
        subtitle="Percentage & split commission calculations linked to confirmed bookings"
        breadcrumbs={[{ label: 'Finance', to: '/finance' }, { label: 'Commissions' }]}
      />
      <DataTable data={commissions} columns={columns} searchPlaceholder="Search commission, agent..." />
    </div>
  );
}
