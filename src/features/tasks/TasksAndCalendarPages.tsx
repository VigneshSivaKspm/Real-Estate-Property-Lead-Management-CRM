import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Bell, Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { ActivityLog, Task } from '@/types/models';
import { createId, formatDate, formatDateTime, formatRelative, nowISO, todayISO } from '@/utils/format';

export function TasksPage() {
  const activeUserId = useAppStore((s) => s.activeUserId);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(todayISO());
  const [priority, setPriority] = useState<Task['priority']>('Warm');

  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);

  const handleAdd = async () => {
    if (!title.trim()) return;
    const refNo = await nextRefNumber('TSK');
    const ts = nowISO();
    await db.tasks.add({
      id: createId(),
      refNo,
      title: title.trim(),
      assignedUserId: activeUserId,
      startDate: todayISO(),
      dueDate,
      priority,
      status: 'Pending',
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    toast.success(`Task ${refNo} created`);
    setTitle('');
    setModalOpen(false);
  };

  const columns = useMemo<ColumnDef<Task, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'ID' },
      { accessorKey: 'title', header: 'Task', cell: ({ row }) => <span className="font-semibold">{row.original.title}</span> },
      { accessorKey: 'relatedEntityLabel', header: 'Related', cell: ({ row }) => row.original.relatedEntityLabel ?? '—' },
      { id: 'assigned', header: 'Assigned To', accessorFn: (r) => empMap.get(r.assignedUserId) ?? '—' },
      { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'act',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status !== 'Completed' ? (
            <button
              type="button"
              onClick={async () => {
                await db.tasks.update(row.original.id, { status: 'Completed', completedAt: nowISO() });
                toast.success('Task completed');
              }}
              className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]"
            >
              <Check className="h-3 w-3" /> Done
            </button>
          ) : null,
      },
    ],
    [empMap]
  );

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Manage personal and team operational tasks with priorities & due dates"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Tasks' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Add Task
          </button>
        }
      />
      <DataTable data={tasks} columns={columns} searchPlaceholder="Search tasks..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Task"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleAdd} className="crm-btn crm-btn-primary">Create</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="crm-label">Task Title *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Due Date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value as Task['priority'])} className="crm-input">
              <option value="Hot">Hot</option>
              <option value="Warm">Warm</option>
              <option value="Cold">Cold</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function CalendarPage() {
  const followUps = useLiveQuery(() => db.followUps.toArray(), []) ?? [];
  const visits = useLiveQuery(() => db.siteVisits.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const installments = useLiveQuery(() => db.installments.toArray(), []) ?? [];

  const events = useMemo(() => {
    const list: { id: string; date: string; time: string; type: string; title: string; status: string }[] = [];
    followUps.slice(0, 40).forEach((f) => list.push({ id: f.id, date: f.scheduledDate, time: f.scheduledTime, type: 'Follow-up', title: `${f.contactName} — ${f.subject}`, status: f.status }));
    visits.slice(0, 40).forEach((v) => list.push({ id: v.id, date: v.visitDate, time: v.startTime, type: 'Site Visit', title: `${v.visitorName} (${v.meetingLocation})`, status: v.status }));
    tasks.slice(0, 30).forEach((t) => list.push({ id: t.id, date: t.dueDate, time: 'All day', type: 'Task', title: t.title, status: t.status }));
    installments.filter((i) => i.status !== 'Paid' && i.status !== 'Cancelled').slice(0, 20).forEach((i) => list.push({ id: i.id, date: i.dueDate, time: 'Due', type: 'Installment', title: i.name, status: i.status }));
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [followUps, visits, tasks, installments]);

  const grouped = useMemo(() => {
    const m = new Map<string, typeof events>();
    events.slice(0, 60).forEach((e) => {
      const arr = m.get(e.date) ?? [];
      arr.push(e);
      m.set(e.date, arr);
    });
    return Array.from(m.entries());
  }, [events]);

  return (
    <div>
      <PageHeader title="Unified Calendar & Agenda" subtitle="Follow-ups, site visits, tasks & installment due dates" breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Calendar' }]} />
      <div className="space-y-3">
        {grouped.map(([date, items]) => (
          <div key={date} className="crm-card p-3.5">
            <div className="text-xs font-bold text-[var(--primary)] mb-2 pb-1.5 border-b border-[var(--border)]">
              {formatDate(date, 'EEEE, dd MMM yyyy')} ({items.length})
            </div>
            <div className="space-y-2">
              {items.map((ev) => (
                <div key={`${ev.type}-${ev.id}`} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-bold uppercase shrink-0">
                      {ev.type}
                    </span>
                    <span className="text-[var(--text-secondary)] shrink-0 tabular-nums">{ev.time}</span>
                    <span className="font-medium truncate">{ev.title}</span>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifs = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const handleMarkAll = async () => {
    await Promise.all(notifs.filter((n) => !n.isRead).map((n) => db.notifications.update(n.id, { isRead: true })));
    toast.success('All notifications marked read');
  };

  return (
    <div>
      <PageHeader
        title="Notification Centre"
        subtitle="In-app alerts generated from follow-ups, site visits, bookings, payments, reservations & documents"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Notifications' }]}
        actions={
          <button type="button" onClick={handleMarkAll} className="crm-btn crm-btn-secondary">
            Mark All Read
          </button>
        }
      />
      <div className="crm-card divide-y divide-[var(--border)]">
        {notifs.map((n) => (
          <div
            key={n.id}
            onClick={async () => {
              await db.notifications.update(n.id, { isRead: true });
              if (n.relatedRoute) navigate(n.relatedRoute);
            }}
            className={`flex items-start gap-3 p-3.5 cursor-pointer hover:bg-[var(--surface-muted)] ${!n.isRead ? 'bg-[var(--accent-soft)]/30' : ''}`}
          >
            <Bell className={`h-4 w-4 mt-0.5 shrink-0 ${!n.isRead ? 'text-[var(--primary)]' : 'text-[var(--text-secondary)]'}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">{n.title}</span>
                <span className="text-[11px] text-[var(--text-secondary)]">{formatRelative(n.createdAt)}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{n.description}</p>
            </div>
            <StatusBadge status={n.category} variant="neutral" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivityCentrePage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().limit(150).toArray(), []) ?? [];
  const columns = useMemo<ColumnDef<ActivityLog, unknown>[]>(
    () => [
      { accessorKey: 'createdAt', header: 'Timestamp', cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.createdAt)}</span> },
      { accessorKey: 'userName', header: 'User' },
      { accessorKey: 'action', header: 'Action', cell: ({ row }) => <span className="font-mono text-[11px] font-semibold text-[var(--primary)]">{row.original.action}</span> },
      { accessorKey: 'entityRef', header: 'Reference' },
      { accessorKey: 'description', header: 'Description' },
    ],
    []
  );

  return (
    <div>
      <PageHeader
        title="Activity Centre"
        subtitle="Chronological demonstration audit log of business actions across all modules"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Activity' }]}
      />
      <DataTable data={logs} columns={columns} searchPlaceholder="Search action, user, reference..." />
    </div>
  );
}
