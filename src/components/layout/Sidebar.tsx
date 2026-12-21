import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as Icons from 'lucide-react';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { BRANDING } from '@/config/branding';
import { NAV_GROUPS } from '@/config/navigation';
import { canViewModule } from '@/config/permissions';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/utils/cn';
import { todayISO } from '@/utils/format';

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const IconComp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  if (!IconComp) return <Icons.Circle className={className} />;
  return <IconComp className={className} />;
}

export function Sidebar() {
  const location = useLocation();
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const mobileOpen = useAppStore((s) => s.mobileSidebarOpen);
  const activeRole = useAppStore((s) => s.activeRole);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const setMobileOpen = useAppStore((s) => s.setMobileSidebarOpen);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    properties: true,
    leads: true,
    customers: false,
    'site-visits': true,
    'sales-bookings': true,
    finance: true,
    team: false,
    marketing: false,
    documents: false,
    tasks: false,
    reports: false,
    settings: false,
  });

  const today = todayISO();
  const counts = useLiveQuery(async () => {
    const [hotLeads, todayFollowUps, upcomingVisits, pendingBookings, overduePayments, expiringDocs, openTasks, unreadNotifs] =
      await Promise.all([
        db.leads.where('priority').equals('Hot').filter((l) => l.stage !== 'Lost' && l.stage !== 'Converted').count(),
        db.followUps.where('scheduledDate').equals(today).filter((f) => f.status === 'Pending').count(),
        db.siteVisits.where('status').equals('Scheduled').count(),
        db.bookings.where('status').equals('Pending approval').count(),
        db.installments.where('status').equals('Overdue').count(),
        db.documents.filter((d) => d.verificationStatus === 'Expired').count(),
        db.tasks.filter((t) => t.status === 'Pending' || t.status === 'Overdue').count(),
        db.notifications.filter((n) => !n.isRead && !n.dismissed).count(),
      ]);
    return { hotLeads, todayFollowUps, upcomingVisits, pendingBookings, overduePayments, expiringDocs, openTasks, unreadNotifs };
  }, [today]);

  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((item) => canViewModule(activeRole, item.module)),
      })).filter((g) => g.items.length > 0),
    [activeRole]
  );

  const isActive = (path: string) => {
    const [pathname, search] = path.split('?');
    if (search) {
      return location.pathname === pathname && location.search === `?${search}`;
    }
    if (pathname === '/dashboard') {
      return location.pathname === '/' || location.pathname === '/dashboard';
    }
    return location.pathname === pathname && !location.search;
  };

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderContent = (isMobile: boolean) => {
    const isNarrow = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-text)]">
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--sidebar-border)] px-3">
          <Link
            to="/dashboard"
            onClick={() => isMobile && setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2.5"
          >
            <img
              src={BRANDING.logoUrl}
              alt={BRANDING.companyName}
              className="h-8 w-8 shrink-0 rounded-md object-contain bg-white/95 p-0.5"
            />
            {!isNarrow && (
              <div className="min-w-0 leading-tight">
                <div className="truncate font-heading text-sm font-extrabold tracking-tight text-white">
                  {BRANDING.shortName}
                </div>
                <div className="truncate text-[10px] text-[var(--sidebar-muted)]">
                  Powered by {BRANDING.companyName}
                </div>
              </div>
            )}
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1 text-[var(--sidebar-muted)] hover:bg-white/10 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden lg:inline-flex rounded-lg p-1 text-[var(--sidebar-muted)] hover:bg-white/10 hover:text-white"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2" aria-label="Main navigation">
          {visibleGroups.map((group) => {
            const expanded = isNarrow || openGroups[group.id];
            return (
              <div key={group.id}>
                {!isNarrow && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--sidebar-muted)] hover:text-white transition-colors"
                  >
                    <span>{group.label}</span>
                    {expanded ? (
                      <ChevronDown className="h-3 w-3 opacity-70" />
                    ) : (
                      <ChevronRight className="h-3 w-3 opacity-70" />
                    )}
                  </button>
                )}
                {expanded && (
                  <div className="mt-0.5 space-y-0.5">
                    {group.items.map((item) => {
                      const active = isActive(item.path);
                      const badge = item.badgeKey && counts ? counts[item.badgeKey] : 0;
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => isMobile && setMobileOpen(false)}
                          title={isNarrow ? item.label : undefined}
                          className={cn(
                            'group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors',
                            active
                              ? 'bg-[var(--sidebar-active)] text-white shadow-xs'
                              : 'text-[var(--sidebar-text)]/85 hover:bg-white/8 hover:text-white',
                            isNarrow && 'justify-center px-0'
                          )}
                        >
                          <DynamicIcon
                            name={item.icon}
                            className={cn(
                              'h-4 w-4 shrink-0',
                              active ? 'text-[var(--accent)]' : 'text-[var(--sidebar-muted)] group-hover:text-white'
                            )}
                          />
                          {!isNarrow && (
                            <>
                              <span className="truncate flex-1">{item.label}</span>
                              {badge > 0 && (
                                <span
                                  className={cn(
                                    'rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums',
                                    active
                                      ? 'bg-[var(--accent)] text-[#122f2d]'
                                      : 'bg-white/15 text-white'
                                  )}
                                >
                                  {badge > 99 ? '99+' : badge}
                                </span>
                              )}
                            </>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer Developer Credit */}
        <div className="border-t border-[var(--sidebar-border)] px-3 py-2.5 text-center">
          {isNarrow ? (
            <a
              href={BRANDING.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Crafted By Legendary One"
              className="leo-credit-gradient text-[11px]"
            >
              L1
            </a>
          ) : (
            <div className="text-[11px] text-[var(--sidebar-muted)] leading-snug">
              Crafted By{' '}
              <a
                href={BRANDING.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="leo-credit-gradient hover:underline"
              >
                {BRANDING.companyName}
              </a>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 h-screen sticky top-0 border-r border-[var(--sidebar-border)] transition-all duration-200 no-print',
          collapsed ? 'w-[72px]' : 'w-[256px]'
        )}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[85vw] shadow-2xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
