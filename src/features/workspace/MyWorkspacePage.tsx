import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatDate, nowISO, todayISO } from '@/utils/format';
import { formatINRCompact } from '@/utils/money';

export function MyWorkspacePage() {
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const today = todayISO();

  const myLeads = useLiveQuery(() => db.leads.where('assignedEmployeeId').equals(activeUserId).toArray(), [activeUserId]) ?? [];
  const allLeads = useLiveQuery(() => db.leads.limit(10).toArray(), []) ?? [];
  const myTasks = useLiveQuery(() => db.tasks.where('assignedUserId').equals(activeUserId).toArray(), [activeUserId]) ?? [];
  const myBookings = useLiveQuery(() => db.bookings.where('assignedEmployeeId').equals(activeUserId).toArray(), [activeUserId]) ?? [];
  const todayFollowUps = useLiveQuery(() => db.followUps.where('scheduledDate').equals(today).toArray(), [today]) ?? [];

  const displayLeads = myLeads.length > 0 ? myLeads.slice(0, 8) : allLeads.slice(0, 8);
  const convertedCount = myLeads.filter((l) => l.stage === 'Converted').length;
  const convRate = myLeads.length ? ((convertedCount / myLeads.length) * 100).toFixed(1) : '0.0';
  const totalSales = myBookings.filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + b.finalValuePaise, 0);

  return (
    <div>
      <PageHeader
        title={`My Workspace — ${activeUserName}`}
        subtitle="Personal assigned leads, today's follow-ups, tasks & conversion metrics"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'My Workspace' }]}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-4">
        <div className="crm-card p-4"><div className="text-xs text-[var(--text-secondary)]">Assigned Leads</div><div className="text-xl font-bold mt-1 tabular-nums">{myLeads.length}</div></div>
        <div className="crm-card p-4"><div className="text-xs text-[var(--text-secondary)]">Conversion Rate</div><div className="text-xl font-bold mt-1 tabular-nums text-[var(--success)]">{convRate}%</div></div>
        <div className="crm-card p-4"><div className="text-xs text-[var(--text-secondary)]">Completed Bookings</div><div className="text-xl font-bold mt-1 tabular-nums">{myBookings.length}</div></div>
        <div className="crm-card p-4"><div className="text-xs text-[var(--text-secondary)]">Attributed Sales</div><div className="text-xl font-bold mt-1 tabular-nums text-[var(--primary)]">{formatINRCompact(totalSales)}</div></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="crm-card p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold">Priority Leads</h3>
            <Link to="/leads" className="text-xs font-semibold text-[var(--primary)] hover:underline">All Leads</Link>
          </div>
          <div className="divide-y divide-[var(--border)] text-xs">
            {displayLeads.map((l) => (
              <Link key={l.id} to={`/leads/${l.id}`} className="flex items-center justify-between py-2 hover:bg-[var(--surface-muted)] px-1 rounded">
                <div>
                  <div className="font-semibold">{l.fullName}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{l.refNo} • {l.city}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={l.priority} />
                  <StatusBadge status={l.stage} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="crm-card p-4">
            <h3 className="text-sm font-bold mb-2">Pending Tasks ({myTasks.filter((t) => t.status !== 'Completed').length})</h3>
            <div className="divide-y divide-[var(--border)] text-xs">
              {myTasks.slice(0, 6).map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2 gap-2">
                  <div>
                    <div className={`font-medium ${t.status === 'Completed' ? 'line-through text-[var(--text-secondary)]' : ''}`}>{t.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Due {formatDate(t.dueDate)}</div>
                  </div>
                  {t.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await db.tasks.update(t.id, { status: 'Completed', completedAt: nowISO() });
                        toast.success('Task completed');
                      }}
                      className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Done
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="crm-card p-4">
            <h3 className="text-sm font-bold mb-2">Today's Follow-ups ({todayFollowUps.length})</h3>
            <div className="divide-y divide-[var(--border)] text-xs">
              {todayFollowUps.slice(0, 5).map((f) => (
                <div key={f.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-semibold">{f.contactName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{f.scheduledTime} • {f.type}</div>
                  </div>
                  <StatusBadge status={f.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
