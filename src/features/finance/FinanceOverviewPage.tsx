import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '@/components/common/PageHeader';
import { db } from '@/database/db';
import { formatINRCompact } from '@/utils/money';

const CHART_COLORS = ['#163D3A', '#245B54', '#C5A46D', '#2563EB', '#15803D', '#D97706'];

export function FinanceOverviewPage() {
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const commissions = useLiveQuery(() => db.commissions.toArray(), []) ?? [];
  const installments = useLiveQuery(() => db.installments.toArray(), []) ?? [];
  const rentals = useLiveQuery(() => db.rentals.toArray(), []) ?? [];

  const metrics = useMemo(() => {
    const activeBkgs = bookings.filter((b) => b.status !== 'Cancelled');
    const confirmedValue = activeBkgs.reduce((s, b) => s + b.finalValuePaise, 0);
    const grossCollections = payments.filter((p) => p.status === 'Confirmed').reduce((s, p) => s + p.amountPaise, 0);
    const totalRefunds = refunds.filter((r) => r.status === 'Approved' || r.status === 'Recorded as refunded').reduce((s, r) => s + r.amountPaise, 0);
    const netCollections = grossCollections - totalRefunds;
    const outstanding = Math.max(0, confirmedValue - netCollections);
    const overdueInst = installments.filter((i) => i.status === 'Overdue').reduce((s, i) => s + (i.dueAmountPaise - i.paidAmountPaise), 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amountPaise, 0);
    const commPayable = commissions.filter((c) => c.status !== 'Reversed' && c.status !== 'Paid').reduce((s, c) => s + (c.amountPaise - c.paidAmountPaise), 0);
    const commPaid = commissions.reduce((s, c) => s + c.paidAmountPaise, 0);
    const refundableDeposits = rentals.filter((r) => r.status === 'Active' || r.status === 'Expiring soon').reduce((s, r) => s + r.securityDepositPaise, 0);
    return { confirmedValue, grossCollections, totalRefunds, netCollections, outstanding, overdueInst, totalExpenses, commPayable, commPaid, refundableDeposits };
  }, [bookings, payments, refunds, expenses, commissions, installments, rentals]);

  const methodData = useMemo(() => {
    const map = new Map<string, number>();
    payments.filter((p) => p.status === 'Confirmed').forEach((p) => {
      map.set(p.method, (map.get(p.method) ?? 0) + p.amountPaise / 100);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value: Math.round(value) }));
  }, [payments]);

  const expenseByCat = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amountPaise / 100);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value: Math.round(value) })).slice(0, 7);
  }, [expenses]);

  const cards = [
    { label: 'Confirmed Transaction Value', value: formatINRCompact(metrics.confirmedValue), note: 'Property sales value' },
    { label: 'Net Collections', value: formatINRCompact(metrics.netCollections), note: 'Gross minus refunds', cls: 'text-[var(--success)]' },
    { label: 'Outstanding Receivables', value: formatINRCompact(metrics.outstanding), note: 'Balance to collect', cls: 'text-[var(--warning)]' },
    { label: 'Overdue Installments', value: formatINRCompact(metrics.overdueInst), note: 'Action required', cls: 'text-[var(--danger)]' },
    { label: 'Business Expenses', value: formatINRCompact(metrics.totalExpenses), note: 'Operating outflow' },
    { label: 'Commission Payable', value: formatINRCompact(metrics.commPayable), note: 'Unpaid agent payouts' },
    { label: 'Commission Paid', value: formatINRCompact(metrics.commPaid), note: 'Disbursed to agents' },
    { label: 'Refundable Deposits', value: formatINRCompact(metrics.refundableDeposits), note: 'Not earned revenue' },
  ];

  return (
    <div>
      <PageHeader
        title="Financial Overview"
        subtitle="Demo financial ledger separating property transaction value, agency expenses, commissions & refundable rental deposits"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Finance' }]}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-5">
        {cards.map((c) => (
          <div key={c.label} className="crm-card p-4">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">{c.label}</div>
            <div className={`mt-1 text-xl font-extrabold tabular-nums ${c.cls ?? 'text-[var(--text-primary)]'}`}>{c.value}</div>
            <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{c.note}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="crm-card p-4">
          <h3 className="text-sm font-bold mb-3">Collections by Payment Method</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={methodData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={3}>
                  {methodData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => `₹${Number(v ?? 0).toLocaleString('en-IN')}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="crm-card p-4">
          <h3 className="text-sm font-bold mb-3">Business Expenses by Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseByCat}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => `₹${Number(v ?? 0).toLocaleString('en-IN')}`} />
                <Bar dataKey="value" fill="#163D3A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
