import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DataTable } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { calculateCampaignMetrics } from '@/services/business/calculations';
import { formatDate } from '@/utils/format';
import { formatINR, formatINRCompact } from '@/utils/money';

export function CampaignsPage() {
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];

  const enriched = useMemo(() => {
    return campaigns.map((c) => {
      const cLeads = leads.filter((l) => l.campaignId === c.id);
      const qualified = cLeads.filter((l) => l.stage !== 'New enquiry' && l.stage !== 'Lost').length;
      const converted = cLeads.filter((l) => l.stage === 'Converted').length;
      const leadIds = new Set(cLeads.map((l) => l.id));
      const cBookings = bookings.filter((b) => b.sourceLeadId && leadIds.has(b.sourceLeadId) && b.status !== 'Cancelled');
      const revenue = cBookings.reduce((s, b) => s + b.finalValuePaise, 0);
      const metrics = calculateCampaignMetrics({
        spendPaise: c.actualSpendPaise,
        attributedLeads: cLeads.length,
        qualifiedLeads: qualified,
        confirmedBookings: cBookings.length,
        convertedLeads: converted,
        attributedRevenuePaise: revenue,
      });
      return {
        ...c,
        leadsCount: cLeads.length,
        qualified,
        bookingsCount: cBookings.length,
        revenuePaise: revenue,
        ...metrics,
      };
    });
  }, [campaigns, leads, bookings]);

  type Row = (typeof enriched)[number];
  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'ID' },
      { accessorKey: 'name', header: 'Campaign', cell: ({ row }) => <span className="font-semibold">{row.original.name}</span> },
      { accessorKey: 'platform', header: 'Platform' },
      { accessorKey: 'startDate', header: 'Start', cell: ({ row }) => formatDate(row.original.startDate) },
      { accessorKey: 'actualSpendPaise', header: 'Spend', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.actualSpendPaise)}</span> },
      { accessorKey: 'leadsCount', header: 'Leads' },
      { accessorKey: 'qualified', header: 'Qualified' },
      { accessorKey: 'bookingsCount', header: 'Bookings' },
      { accessorKey: 'cplPaise', header: 'Cost/Lead', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.cplPaise)}</span> },
      { accessorKey: 'roas', header: 'ROAS', cell: ({ row }) => <span className="font-bold tabular-nums">{row.original.roas}x</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    []
  );

  return (
    <div>
      <PageHeader
        title="Marketing Campaigns"
        subtitle="Attribution metrics computed directly from locally stored leads & bookings (no external ad platform sync)"
        breadcrumbs={[{ label: 'Marketing' }, { label: 'Campaigns' }]}
      />
      <DataTable data={enriched} columns={columns} searchPlaceholder="Search campaign, platform..." />
    </div>
  );
}

export function LeadSourcesPage() {
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const data = useMemo(() => {
    const map = new Map<string, { total: number; converted: number; hot: number }>();
    leads.forEach((l) => {
      const curr = map.get(l.source) ?? { total: 0, converted: 0, hot: 0 };
      curr.total += 1;
      if (l.stage === 'Converted') curr.converted += 1;
      if (l.priority === 'Hot') curr.hot += 1;
      map.set(l.source, curr);
    });
    return Array.from(map.entries())
      .map(([source, v]) => ({ source, ...v, rate: v.total ? Number(((v.converted / v.total) * 100).toFixed(1)) : 0 }))
      .sort((a, b) => b.total - a.total);
  }, [leads]);

  return (
    <div>
      <PageHeader title="Lead Sources & Attribution" subtitle="Volume, hot leads & conversion rates by acquisition channel" breadcrumbs={[{ label: 'Marketing' }, { label: 'Lead Sources' }]} />
      <div className="crm-card p-4 mb-4">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="source" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="total" name="Total Leads" fill="#163D3A" radius={[4, 4, 0, 0]} />
              <Bar dataKey="converted" name="Converted" fill="#C5A46D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="crm-card overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[var(--surface-muted)]">
            <tr>
              <th className="p-3">Lead Source</th>
              <th className="p-3">Total Leads</th>
              <th className="p-3">Hot Leads</th>
              <th className="p-3">Converted</th>
              <th className="p-3">Conversion Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {data.map((r) => (
              <tr key={r.source}>
                <td className="p-3 font-semibold">{r.source}</td>
                <td className="p-3 tabular-nums">{r.total}</td>
                <td className="p-3 tabular-nums">{r.hot}</td>
                <td className="p-3 tabular-nums text-[var(--success)] font-semibold">{r.converted}</td>
                <td className="p-3 tabular-nums font-bold">{r.rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MarketingPerformancePage() {
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];
  const totalBudget = campaigns.reduce((s, c) => s + c.budgetPaise, 0);
  const totalSpend = campaigns.reduce((s, c) => s + c.actualSpendPaise, 0);
  return (
    <div>
      <PageHeader title="Marketing Performance Summary" subtitle="Overall budget utilization across active and completed campaigns" breadcrumbs={[{ label: 'Marketing' }, { label: 'Performance' }]} />
      <div className="grid gap-3 sm:grid-cols-3 mb-4">
        <div className="crm-card p-4"><div className="text-xs text-[var(--text-secondary)]">Total Budget</div><div className="text-xl font-bold mt-1 tabular-nums">{formatINRCompact(totalBudget)}</div></div>
        <div className="crm-card p-4"><div className="text-xs text-[var(--text-secondary)]">Actual Spend</div><div className="text-xl font-bold mt-1 tabular-nums text-[var(--primary)]">{formatINRCompact(totalSpend)}</div></div>
        <div className="crm-card p-4"><div className="text-xs text-[var(--text-secondary)]">Utilization</div><div className="text-xl font-bold mt-1 tabular-nums">{totalBudget ? ((totalSpend / totalBudget) * 100).toFixed(1) : 0}%</div></div>
      </div>
      <CampaignsPage />
    </div>
  );
}
