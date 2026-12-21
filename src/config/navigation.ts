import type { ModuleKey } from '@/types/models';

export interface NavItemConfig {
  label: string;
  path: string;
  icon: string;
  module: ModuleKey;
  badgeKey?: 'hotLeads' | 'todayFollowUps' | 'upcomingVisits' | 'pendingBookings' | 'overduePayments' | 'expiringDocs' | 'openTasks' | 'unreadNotifs';
}

export interface NavGroupConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'overview',
    label: 'OVERVIEW',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard', module: 'dashboard' },
      { label: 'My Workspace', path: '/workspace', icon: 'Briefcase', module: 'workspace' },
      { label: 'Activity Centre', path: '/activity', icon: 'Activity', module: 'activity' },
    ],
  },
  {
    id: 'properties',
    label: 'PROPERTY MANAGEMENT',
    items: [
      { label: 'All Properties', path: '/properties', icon: 'Building2', module: 'properties' },
      { label: 'Residential', path: '/properties?category=Residential', icon: 'Home', module: 'properties' },
      { label: 'Commercial', path: '/properties?category=Commercial', icon: 'Store', module: 'properties' },
      { label: 'Land & Plots', path: '/properties?category=Land', icon: 'Map', module: 'properties' },
      { label: 'Real Estate Projects', path: '/projects', icon: 'Layers', module: 'projects' },
      { label: 'Unit Inventory', path: '/inventory', icon: 'Grid3x3', module: 'inventory' },
      { label: 'Property Owners', path: '/owners', icon: 'UserCheck', module: 'owners' },
      { label: 'Property Matching', path: '/properties/matching', icon: 'Sparkles', module: 'properties' },
      { label: 'Archived Properties', path: '/properties/archived', icon: 'Archive', module: 'properties' },
    ],
  },
  {
    id: 'leads',
    label: 'LEAD MANAGEMENT',
    items: [
      { label: 'All Leads', path: '/leads', icon: 'Users', module: 'leads' },
      { label: 'Sales Pipeline', path: '/leads/pipeline', icon: 'Kanban', module: 'pipeline' },
      { label: 'New Enquiries', path: '/leads?stage=New+enquiry', icon: 'Inbox', module: 'leads' },
      { label: 'Hot Leads', path: '/leads?priority=Hot', icon: 'Flame', module: 'leads', badgeKey: 'hotLeads' },
      { label: 'Lead Assignments', path: '/leads/assignments', icon: 'UserPlus', module: 'leads' },
      { label: 'Follow-ups', path: '/followups', icon: 'PhoneCall', module: 'followups', badgeKey: 'todayFollowUps' },
      { label: 'Lost Leads', path: '/leads/lost', icon: 'UserX', module: 'leads' },
    ],
  },
  {
    id: 'customers',
    label: 'CUSTOMERS',
    items: [
      { label: 'All Customers', path: '/customers', icon: 'Contact', module: 'customers' },
      { label: 'Requirements', path: '/customers?tab=requirements', icon: 'ListChecks', module: 'customers' },
      { label: 'Customer Activity', path: '/customers?tab=activity', icon: 'History', module: 'customers' },
      { label: 'Customer Documents', path: '/documents?category=Customer', icon: 'FileText', module: 'documents' },
    ],
  },
  {
    id: 'site-visits',
    label: 'SITE VISITS',
    items: [
      { label: 'All Site Visits', path: '/site-visits', icon: 'MapPin', module: 'site_visits' },
      { label: 'Visit Calendar', path: '/site-visits/calendar', icon: 'CalendarDays', module: 'site_visits' },
      { label: 'Upcoming Visits', path: '/site-visits?status=Scheduled', icon: 'Clock', module: 'site_visits', badgeKey: 'upcomingVisits' },
      { label: 'Visit Feedback', path: '/site-visits?status=Completed', icon: 'MessageSquare', module: 'site_visits' },
    ],
  },
  {
    id: 'sales-bookings',
    label: 'SALES & BOOKINGS',
    items: [
      { label: 'Property Quotations', path: '/quotations', icon: 'FileSpreadsheet', module: 'quotations' },
      { label: 'Reservations', path: '/reservations', icon: 'BookmarkCheck', module: 'reservations' },
      { label: 'Bookings', path: '/bookings', icon: 'KeyRound', module: 'bookings', badgeKey: 'pendingBookings' },
      { label: 'Sales Transactions', path: '/sales', icon: 'BadgeCheck', module: 'sales' },
      { label: 'Rental Transactions', path: '/rentals', icon: 'Building', module: 'rentals' },
      { label: 'Cancellations', path: '/cancellations', icon: 'Ban', module: 'bookings' },
    ],
  },
  {
    id: 'finance',
    label: 'FINANCE',
    items: [
      { label: 'Financial Overview', path: '/finance', icon: 'Wallet', module: 'finance' },
      { label: 'Payment Collections', path: '/finance/payments', icon: 'IndianRupee', module: 'payments' },
      { label: 'Installment Plans', path: '/finance/installments', icon: 'CalendarClock', module: 'installments' },
      { label: 'Outstanding', path: '/finance/outstanding', icon: 'AlertCircle', module: 'installments', badgeKey: 'overduePayments' },
      { label: 'Receipts', path: '/finance/receipts', icon: 'Receipt', module: 'payments' },
      { label: 'Refunds', path: '/finance/refunds', icon: 'Undo2', module: 'refunds' },
      { label: 'Business Expenses', path: '/finance/expenses', icon: 'CreditCard', module: 'expenses' },
      { label: 'Agent Commissions', path: '/finance/commissions', icon: 'Percent', module: 'commissions' },
    ],
  },
  {
    id: 'team',
    label: 'TEAM MANAGEMENT',
    items: [
      { label: 'Employees', path: '/employees', icon: 'UsersRound', module: 'employees' },
      { label: 'Sales Executives', path: '/employees?role=sales_executive', icon: 'UserCog', module: 'employees' },
      { label: 'Agents & Brokers', path: '/agents', icon: 'Handshake', module: 'agents' },
      { label: 'Teams', path: '/teams', icon: 'Network', module: 'teams' },
      { label: 'Performance', path: '/performance', icon: 'TrendingUp', module: 'employees' },
      { label: 'Targets', path: '/targets', icon: 'Target', module: 'targets' },
    ],
  },
  {
    id: 'marketing',
    label: 'MARKETING',
    items: [
      { label: 'Campaigns', path: '/marketing/campaigns', icon: 'Megaphone', module: 'marketing' },
      { label: 'Lead Sources', path: '/marketing/sources', icon: 'Share2', module: 'marketing' },
      { label: 'Performance', path: '/marketing/performance', icon: 'BarChart3', module: 'marketing' },
      { label: 'Marketing Expenses', path: '/finance/expenses?category=Marketing', icon: 'Coins', module: 'expenses' },
    ],
  },
  {
    id: 'documents',
    label: 'DOCUMENTS',
    items: [
      { label: 'Document Centre', path: '/documents', icon: 'FolderOpen', module: 'documents' },
      { label: 'Property Docs', path: '/documents?category=Property', icon: 'FileCheck', module: 'documents' },
      { label: 'Booking Docs', path: '/documents?category=Booking', icon: 'Files', module: 'documents' },
      { label: 'Templates', path: '/documents/templates', icon: 'FileCode', module: 'documents' },
      { label: 'Expiry Alerts', path: '/documents/expiry', icon: 'FileWarning', module: 'documents', badgeKey: 'expiringDocs' },
    ],
  },
  {
    id: 'tasks',
    label: 'TASKS & CALENDAR',
    items: [
      { label: 'My Tasks', path: '/tasks?scope=mine', icon: 'CheckSquare', module: 'tasks', badgeKey: 'openTasks' },
      { label: 'All Tasks', path: '/tasks', icon: 'ClipboardList', module: 'tasks' },
      { label: 'Calendar', path: '/calendar', icon: 'Calendar', module: 'calendar' },
      { label: 'Notifications', path: '/notifications', icon: 'Bell', module: 'notifications', badgeKey: 'unreadNotifs' },
    ],
  },
  {
    id: 'reports',
    label: 'REPORTS',
    items: [
      { label: 'Sales Reports', path: '/reports/sales', icon: 'LineChart', module: 'reports' },
      { label: 'Lead Reports', path: '/reports/leads', icon: 'PieChart', module: 'reports' },
      { label: 'Property Reports', path: '/reports/properties', icon: 'BarChart2', module: 'reports' },
      { label: 'Financial Reports', path: '/reports/finance', icon: 'Landmark', module: 'reports' },
      { label: 'Agent Reports', path: '/reports/agents', icon: 'Award', module: 'reports' },
      { label: 'Marketing Reports', path: '/reports/marketing', icon: 'Activity', module: 'reports' },
      { label: 'Site Visit Reports', path: '/reports/site-visits', icon: 'Compass', module: 'reports' },
      { label: 'Custom Reports', path: '/reports/custom', icon: 'SlidersHorizontal', module: 'reports' },
    ],
  },
  {
    id: 'settings',
    label: 'SETTINGS',
    items: [
      { label: 'Business Profile', path: '/settings/business', icon: 'Building2', module: 'settings' },
      { label: 'Branches', path: '/settings/branches', icon: 'GitBranch', module: 'settings' },
      { label: 'Users & Permissions', path: '/settings/users', icon: 'ShieldCheck', module: 'settings' },
      { label: 'Configuration', path: '/settings/configuration', icon: 'Settings2', module: 'settings' },
      { label: 'Appearance', path: '/settings/appearance', icon: 'Palette', module: 'settings' },
      { label: 'Import & Export', path: '/settings/import-export', icon: 'ArrowLeftRight', module: 'settings' },
      { label: 'Backup & Restore', path: '/settings/backup', icon: 'Database', module: 'settings' },
      { label: 'Activity History', path: '/settings/activity', icon: 'ScrollText', module: 'settings' },
      { label: 'Reset Demo Data', path: '/settings/reset', icon: 'RotateCcw', module: 'settings' },
    ],
  },
];
