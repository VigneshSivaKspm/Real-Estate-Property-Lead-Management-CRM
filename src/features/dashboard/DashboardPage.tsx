import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Area,
  AreaChart,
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
import {
  AlertCircle,
  BookmarkCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Flame,
  IndianRupee,
  KeyRound,
  PhoneCall,
  Plus,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatDate, todayISO } from '@/utils/format';
import { formatINRCompact } from '@/utils/money';

const PALETTE = ['#163D3A', '#245B54', '#C5A46D', '#2563EB', '#15803D', '#D97706', '#64748B'];

export function DashboardPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [projectFilter, setProjectFilter] = useState('ALL');
  const today = todayISO();

  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const followUps = useLiveQuery(() => db.followUps.toArray(), []) ?? [];
  const visits = useLiveQuery(() => db.siteVisits.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) ?? [];
  const installments = useLiveQuery(() => db.installments.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const filteredProps = useMemo(
    () =>
      properties.filter((p) => {
        if (p.status === 'Archived') return false;
        if (activeBranchId !== 'ALL' && p.branchId !== activeBranchId) return false;
        if (projectFilter !== 'ALL' && p.projectId !== projectFilter) return false;
        return true;
      }),
    [properties, activeBranchId, projectFilter]
  );

  const filteredLeads = useMemo(
    () =>
      leads.filter((l) => {
        if (activeBranchId !== 'ALL' && l.branchId !== activeBranchId) return false;
        if (projectFilter !== 'ALL' && l.preferredProjectId !== projectFilter) return false;
        return true;
      }),
    [leads, activeBranchId, projectFilter]
  );

  const filteredBookings = useMemo(
    () =>
      bookings.filter((b) => {
        if (activeBranchId !== 'ALL' && b.branchId !== activeBranchId) return false;
        if (projectFilter !== 'ALL' && b.projectId !== projectFilter) return false;
        return true;
      }),
    [bookings, activeBranchId, projectFilter]
  );

  const kpis = useMemo(() => {
    const activeBkgs = filteredBookings.filter((b) => b.status !== 'Cancelled');
    const totalSalesVal = activeBkgs.reduce((s, b) => s + b.finalValuePaise, 0);
    const grossPaid = payments
      .filter((p) => p.status === 'Confirmed' && (activeBranchId === 'ALL' || p.branchId === activeBranchId))
      .reduce((s, p) => s + p.amountPaise, 0);
    const totalRef = refunds
      .filter((r) => r.status === 'Approved' || r.status === 'Recorded as refunded')
      .reduce((s, r) => s + r.amountPaise, 0);
    const netCollections = Math.max(0, grossPaid - totalRef);
    const outstanding = Math.max(0, totalSalesVal - netCollections);

    return {
      totalProperties: filteredProps.length,
      availableProperties: filteredProps.filter((p) => p.status === 'Available').length,
      reservedProperties: filteredProps.filter((p) => p.status === 'Reserved').length,
      soldProperties: filteredProps.filter((p) => p.status === 'Sold').length,
      activeLeads: filteredLeads.filter((l) => l.stage !== 'Lost' && l.stage !== 'Converted').length,
      hotLeads: filteredLeads.filter((l) => l.priority === 'Hot' && l.stage !== 'Lost' && l.stage !== 'Converted').length,
      todayFollowUps: followUps.filter((f) => f.scheduledDate === today && f.status !== 'Completed').length,
      upcomingVisits: visits.filter((v) => v.status === 'Scheduled' || v.status === 'Confirmed').length,
      confirmedBookings: activeBkgs.length,
      totalSalesVal,
      netCollections,
      outstanding,
    };
  }, [filteredProps, filteredLeads, filteredBookings, payments, refunds, followUps, visits, activeBranchId, today]);

  const stageData = useMemo(() => {
    const stages = ['New enquiry', 'Contacted', 'Qualified', 'Property suggested', 'Site visit scheduled', 'Site visit completed', 'Negotiation', 'Booking pending', 'Converted'];
    return stages.map((st) => ({
      stage: st.replace('Site visit ', 'Visit ').replace('Property ', ''),
      count: filteredLeads.filter((l) => l.stage === st).length,
    }));
  }, [filteredLeads]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    filteredProps.forEach((p) => map.set(p.category, (map.get(p.category) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredProps]);

  const monthlyTrend = useMemo(() => {
    const m = new Map<string, { month: string; sales: number; collections: number }>();
    filteredBookings
      .filter((b) => b.status !== 'Cancelled')
      .forEach((b) => {
        const key = b.bookingDate.slice(0, 7);
        const curr = m.get(key) ?? { month: key, sales: 0, collections: 0 };
        curr.sales += Math.round(b.finalValuePaise / 10000000); // Crores / 100? Actually Lakhs below
        m.set(key, curr);
      });
    // Use Lakhs for clean chart scale
    const mapLakhs = new Map<string, { month: string; sales: number; collections: number }>();
    filteredBookings
      .filter((b) => b.status !== 'Cancelled')
      .forEach((b) => {
        const key = b.bookingDate.slice(0, 7);
        const curr = mapLakhs.get(key) ?? { month: key, sales: 0, collections: 0 };
        curr.sales += Number((b.finalValuePaise / 10000000).toFixed(2));
        mapLakhs.set(key, curr);
      });
    payments
      .filter((p) => p.status === 'Confirmed')
      .forEach((p) => {
        const key = p.paymentDate.slice(0, 7);
        const curr = mapLakhs.get(key) ?? { month: key, sales: 0, collections: 0 };
        curr.collections += Number((p.amountPaise / 10000000).toFixed(2));
        mapLakhs.set(key, curr);
      });
    return Array.from(mapLakhs.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [filteredBookings, payments]);

  const projectPerf = useMemo(
    () =>
      projects.slice(0, 8).map((p) => ({
        name: p.name.split(' ').slice(0, 2).join(' '),
        bookings: bookings.filter((b) => b.projectId === p.id && b.status !== 'Cancelled').length,
      })),
    [projects, bookings]
  );

  const sourceDist = useMemo(() => {
    const map = new Map<string, number>();
    filteredLeads.forEach((l) => map.set(l.source, (map.get(l.source) ?? 0) + 1));
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [filteredLeads]);

  const execPerf = useMemo(
    () =>
      employees
        .filter((e) => e.role === 'sales_executive' || e.role === 'sales_manager')
        .map((e) => ({
          name: e.name.split(' ')[0],
          value: Number(
            (
              bookings
                .filter((b) => b.assignedEmployeeId === e.id && b.status !== 'Cancelled')
                .reduce((s, b) => s + b.finalValuePaise, 0) / 10000000
            ).toFixed(2)
          ),
        }))
        .sort((a, b) => b.value - a.value),
    [employees, bookings]
  );

  const kpiCards = [
    { label: 'Total Properties', value: kpis.totalProperties, icon: Building2, to: '/properties', sub: `${kpis.availableProperties} available` },
    { label: 'Available Units', value: kpis.availableProperties, icon: CheckCircle2, to: '/properties?status=Available', cls: 'text-[var(--success)]' },
    { label: 'Reserved Units', value: kpis.reservedProperties, icon: BookmarkCheck, to: '/reservations', cls: 'text-[var(--warning)]' },
    { label: 'Sold Properties', value: kpis.soldProperties, icon: KeyRound, to: '/properties?status=Sold' },
    { label: 'Active Leads', value: kpis.activeLeads, icon: Users, to: '/leads', sub: `${kpis.hotLeads} hot` },
    { label: 'Hot Leads', value: kpis.hotLeads, icon: Flame, to: '/leads?priority=Hot', cls: 'text-[var(--danger)]' },
    { label: "Today's Follow-ups", value: kpis.todayFollowUps, icon: PhoneCall, to: '/followups' },
    { label: 'Upcoming Visits', value: kpis.upcomingVisits, icon: CalendarDays, to: '/site-visits' },
    { label: 'Confirmed Bookings', value: kpis.confirmedBookings, icon: TrendingUp, to: '/bookings' },
    { label: 'Sales Value', value: formatINRCompact(kpis.totalSalesVal), icon: IndianRupee, to: '/sales', cls: 'text-[var(--primary)]' },
    { label: 'Net Collections', value: formatINRCompact(kpis.netCollections), icon: Wallet, to: '/finance/payments', cls: 'text-[var(--success)]' },
    { label: 'Outstanding', value: formatINRCompact(kpis.outstanding), icon: AlertCircle, to: '/finance/outstanding', cls: 'text-[var(--warning)]' },
  ];

  const todayFollowUpList = followUps.filter((f) => f.scheduledDate === today && f.status !== 'Completed').slice(0, 5);
  const upcomingVisitList = visits.filter((v) => v.status === 'Scheduled' || v.status === 'Confirmed').slice(0, 5);
  const overdueInstList = installments.filter((i) => i.status === 'Overdue').slice(0, 5);

  return (
    <div>
      <PageHeader
        title={`Good day, ${activeUserName.split(' ')[0]}`}
        subtitle="Live operational overview computed from persistent IndexedDB records across properties, leads, sales & finance"
        actions={
          <>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="crm-input w-auto py-1.5 text-xs"
              aria-label="Filter dashboard by project"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <Link to="/leads/new" className="crm-btn crm-btn-secondary">
              <Plus className="h-3.5 w-3.5" /> New Lead
            </Link>
            <Link to="/bookings/new" className="crm-btn crm-btn-primary">
              <KeyRound className="h-3.5 w-3.5" /> New Booking
            </Link>
          </>
        }
      />

      {/* 12 Dynamic KPI Cards */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 mb-5">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => navigate(card.to)}
            className="crm-card crm-card-hover p-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
                {card.label}
              </span>
              <card.icon className="h-4 w-4 shrink-0 text-[var(--primary)]/70" />
            </div>
            <div className={`mt-1.5 text-lg font-extrabold tabular-nums ${card.cls ?? 'text-[var(--text-primary)]'}`}>
              {card.value}
            </div>
            {card.sub && (
              <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{card.sub}</div>
            )}
          </button>
        ))}
      </div>

      {/* Primary Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <div className="crm-card p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold">Monthly Sales Value vs Collections (₹ Cr)</h3>
            <span className="text-[11px] text-[var(--text-secondary)]">From stored bookings &amp; payments</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#163D3A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#163D3A" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="colFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C5A46D" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C5A46D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `₹${v} Cr`} />
                <Area type="monotone" dataKey="sales" name="Sales Value" stroke="#163D3A" fill="url(#salesFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="collections" name="Collections" stroke="#C5A46D" fill="url(#colFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="crm-card p-4">
          <h3 className="text-sm font-bold mb-3">Properties by Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={82} paddingAngle={3}>
                  {categoryData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <div className="crm-card p-4 lg:col-span-2">
          <h3 className="text-sm font-bold mb-3">Lead Conversion Funnel</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" name="Leads" fill="#245B54" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="crm-card p-4">
          <h3 className="text-sm font-bold mb-3">Top Lead Sources</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceDist} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="value" name="Leads" fill="#C5A46D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Third Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2 mb-4">
        <div className="crm-card p-4">
          <h3 className="text-sm font-bold mb-3">Project-wise Bookings</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectPerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="bookings" fill="#163D3A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="crm-card p-4">
          <h3 className="text-sm font-bold mb-3">Sales Executive Performance (₹ Cr)</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={execPerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => `₹${v} Cr`} />
                <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Actionable Operational Widgets */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="crm-card p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold">Today's Follow-ups</h3>
            <Link to="/followups" className="text-[11px] font-semibold text-[var(--primary)] hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-[var(--border)] text-xs">
            {todayFollowUpList.length === 0 ? (
              <p className="py-3 text-[var(--text-secondary)]">No pending follow-ups for today.</p>
            ) : (
              todayFollowUpList.map((f) => (
                <div key={f.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{f.contactName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{f.scheduledTime} • {f.type}</div>
                  </div>
                  <StatusBadge status={f.priority} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="crm-card p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold">Upcoming Site Visits</h3>
            <Link to="/site-visits" className="text-[11px] font-semibold text-[var(--primary)] hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-[var(--border)] text-xs">
            {upcomingVisitList.length === 0 ? (
              <p className="py-3 text-[var(--text-secondary)]">No upcoming site visits.</p>
            ) : (
              upcomingVisitList.map((v) => (
                <div key={v.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{v.visitorName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{formatDate(v.visitDate)} • {v.startTime}</div>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="crm-card p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold">Overdue Installments</h3>
            <Link to="/finance/outstanding" className="text-[11px] font-semibold text-[var(--primary)] hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-[var(--border)] text-xs">
            {overdueInstList.length === 0 ? (
              <p className="py-3 text-[var(--text-secondary)]">No overdue installments.</p>
            ) : (
              overdueInstList.map((i) => (
                <div key={i.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{i.name}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Due {formatDate(i.dueDate)}</div>
                  </div>
                  <span className="font-bold text-[var(--danger)] tabular-nums">
                    {formatINRCompact(i.dueAmountPaise - i.paidAmountPaise)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
