import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  Building2,
  CalendarPlus,
  CreditCard,
  IndianRupee,
  KeyRound,
  Menu,
  Monitor,
  Moon,
  PhoneCall,
  Plus,
  Search,
  Shield,
  Sun,
  UserPlus,
  Users,
} from 'lucide-react';
import { ROLE_LABELS } from '@/config/constants';
import { db } from '@/database/db';
import { useAppStore, type ThemeMode } from '@/stores/appStore';
import type { RoleName } from '@/types/models';
import { formatDate, formatRelative, getInitials } from '@/utils/format';

export function Header() {
  const navigate = useNavigate();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const setActiveBranchId = useAppStore((s) => s.setActiveBranchId);
  const activeRole = useAppStore((s) => s.activeRole);
  const setActiveRole = useAppStore((s) => s.setActiveRole);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const setMobileSidebarOpen = useAppStore((s) => s.setMobileSidebarOpen);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);

  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const notifications =
    useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().limit(8).toArray(), []) ?? [];
  const unreadCount =
    useLiveQuery(() => db.notifications.filter((n) => !n.isRead && !n.dismissed).count(), []) ?? 0;

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
  };

  const quickItems = [
    { label: 'New Lead', to: '/leads/new', icon: UserPlus },
    { label: 'New Property', to: '/properties/new', icon: Building2 },
    { label: 'New Customer', to: '/customers?new=1', icon: Users },
    { label: 'Schedule Site Visit', to: '/site-visits?new=1', icon: CalendarPlus },
    { label: 'Create Follow-up', to: '/followups?new=1', icon: PhoneCall },
    { label: 'Create Booking', to: '/bookings/new', icon: KeyRound },
    { label: 'Record Payment', to: '/finance/payments?new=1', icon: IndianRupee },
    { label: 'Add Expense', to: '/finance/expenses?new=1', icon: CreditCard },
  ];

  const handleNotifClick = async (id: string, route?: string) => {
    await db.notifications.update(id, { isRead: true });
    setNotifOpen(false);
    if (route) navigate(route);
  };

  const handleMarkAllRead = async () => {
    const unread = await db.notifications.filter((n) => !n.isRead).toArray();
    await Promise.all(unread.map((n) => db.notifications.update(n.id, { isRead: true })));
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)]/95 px-3 sm:px-5 backdrop-blur-sm no-print">
      {/* Left */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="inline-flex lg:hidden rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Global Search Trigger */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex w-44 sm:w-64 md:w-80 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--primary)]/50 transition-colors"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate flex-1 text-left">Search properties, leads, bookings...</span>
          <kbd className="hidden sm:inline rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-semibold">
            Ctrl K
          </kbd>
        </button>

        {/* Date */}
        <span className="hidden xl:inline text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDate(new Date().toISOString(), 'EEE, dd MMM yyyy')}
        </span>
      </div>

      {/* Right */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Branch selector */}
        <select
          aria-label="Active Branch"
          value={activeBranchId}
          onChange={(e) => setActiveBranchId(e.target.value)}
          className="hidden md:block rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
        >
          <option value="ALL">All Branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        {/* Quick Create */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setQuickOpen((v) => !v);
              setNotifOpen(false);
              setRoleOpen(false);
            }}
            className="crm-btn crm-btn-primary py-1.5 px-2.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quick Create</span>
          </button>
          {quickOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setQuickOpen(false)} />
              <div className="absolute right-0 z-20 mt-1.5 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl">
                {quickItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setQuickOpen(false);
                      navigate(item.to);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <item.icon className="h-3.5 w-3.5 text-[var(--primary)]" />
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={cycleTheme}
          title={`Theme: ${theme} (click to switch)`}
          aria-label="Toggle theme"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
        >
          {theme === 'dark' ? (
            <Moon className="h-4 w-4" />
          ) : theme === 'system' ? (
            <Monitor className="h-4 w-4" />
          ) : (
            <Sun className="h-4 w-4" />
          )}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setQuickOpen(false);
              setRoleOpen(false);
            }}
            aria-label="Notifications"
            className="relative rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[9px] font-bold text-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 z-20 mt-1.5 w-80 max-w-[90vw] rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
                  <span className="text-xs font-bold">Notifications ({unreadCount})</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] font-semibold text-[var(--primary)] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border)]">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[var(--text-secondary)]">
                      No notifications
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleNotifClick(n.id, n.relatedRoute)}
                        className={`flex w-full flex-col gap-0.5 px-3.5 py-2.5 text-left hover:bg-[var(--surface-muted)] ${
                          !n.isRead ? 'bg-[var(--accent-soft)]/35' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {n.title}
                          </span>
                          <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
                            {formatRelative(n.createdAt)}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                          {n.description}
                        </span>
                      </button>
                    ))
                  )}
                </div>
                <Link
                  to="/notifications"
                  onClick={() => setNotifOpen(false)}
                  className="block border-t border-[var(--border)] bg-[var(--surface-muted)]/50 py-2 text-center text-xs font-semibold text-[var(--primary)] hover:underline"
                >
                  View Notification Centre
                </Link>
              </div>
            </>
          )}
        </div>

        {/* User / Role Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setRoleOpen((v) => !v);
              setQuickOpen(false);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 hover:bg-[var(--surface-muted)] transition-colors"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--primary)] text-[10px] font-bold text-[var(--primary-foreground)]">
              {getInitials(activeUserName)}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-xs font-semibold text-[var(--text-primary)] max-w-[110px] truncate">
                {activeUserName}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)] max-w-[110px] truncate">
                {ROLE_LABELS[activeRole]}
              </div>
            </div>
          </button>
          {roleOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setRoleOpen(false)} />
              <div className="absolute right-0 z-20 mt-1.5 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl">
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Shield className="h-3 w-3" /> Demo Role Switcher
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {(Object.keys(ROLE_LABELS) as RoleName[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setActiveRole(r);
                        setRoleOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                        activeRole === r
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <span>{ROLE_LABELS[r]}</span>
                      {activeRole === r && <span className="text-[10px]">Active</span>}
                    </button>
                  ))}
                </div>
                <div className="mt-1 border-t border-[var(--border)] px-2.5 py-1.5 text-[10px] text-[var(--text-secondary)]">
                  Frontend demo permissions only — not production security.
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
