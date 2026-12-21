import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { MyWorkspacePage } from '@/features/workspace/MyWorkspacePage';
import { PropertiesPage } from '@/features/properties/PropertiesPage';
import { PropertyFormPage } from '@/features/properties/PropertyFormPage';
import { PropertyDetailPage } from '@/features/properties/PropertyDetailPage';
import { PropertyMatchingPage } from '@/features/properties/PropertyMatchingPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { InventoryMatrixPage } from '@/features/inventory/InventoryMatrixPage';
import { OwnersPage } from '@/features/owners/OwnersPage';
import { LeadsPage } from '@/features/leads/LeadsPage';
import { LeadFormPage } from '@/features/leads/LeadFormPage';
import { LeadDetailPage } from '@/features/leads/LeadDetailPage';
import { SalesPipelinePage } from '@/features/pipeline/SalesPipelinePage';
import { FollowUpsPage } from '@/features/followups/FollowUpsPage';
import { CustomerDetailPage, CustomersPage } from '@/features/customers/CustomersPage';
import { SiteVisitsPage } from '@/features/site-visits/SiteVisitsPage';
import { QuotationsPage } from '@/features/quotations/QuotationsPage';
import { ReservationsPage } from '@/features/reservations/ReservationsPage';
import { BookingDetailPage, BookingFormPage, BookingsPage } from '@/features/bookings/BookingsPage';
import { CancellationsPage, RentalsPage, SalesTransactionsPage } from '@/features/sales/SalesAndRentalsPages';
import { FinanceOverviewPage } from '@/features/finance/FinanceOverviewPage';
import { PaymentsPage } from '@/features/finance/PaymentsPage';
import { CommissionsPage, ExpensesPage, InstallmentsPage, RefundsPage } from '@/features/finance/FinanceSubPages';
import { AgentsPage, EmployeesPage, TargetsPage, TeamsPage } from '@/features/team/TeamPages';
import { CampaignsPage, LeadSourcesPage, MarketingPerformancePage } from '@/features/marketing/MarketingPages';
import { DocumentsPage, DocumentTemplatesPage } from '@/features/documents/DocumentsPage';
import { ActivityCentrePage, CalendarPage, NotificationsPage, TasksPage } from '@/features/tasks/TasksAndCalendarPages';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="crm-card p-10 text-center max-w-md mx-auto mt-12">
      <h1 className="text-3xl font-extrabold text-[var(--primary)]">404</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">The requested CRM page was not found.</p>
      <Link to="/dashboard" className="crm-btn crm-btn-primary mt-4">
        Return to Dashboard
      </Link>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'workspace', element: <MyWorkspacePage /> },
      { path: 'activity', element: <ActivityCentrePage /> },

      // Properties
      { path: 'properties', element: <PropertiesPage /> },
      { path: 'properties/new', element: <PropertyFormPage /> },
      { path: 'properties/archived', element: <PropertiesPage archivedOnly /> },
      { path: 'properties/matching', element: <PropertyMatchingPage /> },
      { path: 'properties/:id', element: <PropertyDetailPage /> },
      { path: 'properties/:id/edit', element: <PropertyFormPage /> },

      // Projects & Inventory
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'projects/:id', element: <InventoryMatrixPage /> },
      { path: 'projects/:id/inventory', element: <InventoryMatrixPage /> },
      { path: 'inventory', element: <InventoryMatrixPage /> },
      { path: 'owners', element: <OwnersPage /> },

      // Leads & Pipeline
      { path: 'leads', element: <LeadsPage /> },
      { path: 'leads/new', element: <LeadFormPage /> },
      { path: 'leads/pipeline', element: <SalesPipelinePage /> },
      { path: 'leads/assignments', element: <LeadsPage assignmentsView /> },
      { path: 'leads/lost', element: <LeadsPage lostOnly /> },
      { path: 'leads/:id', element: <LeadDetailPage /> },
      { path: 'leads/:id/edit', element: <LeadFormPage /> },

      // Follow-ups, Customers, Site Visits
      { path: 'followups', element: <FollowUpsPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customers/:id', element: <CustomerDetailPage /> },
      { path: 'site-visits', element: <SiteVisitsPage /> },
      { path: 'site-visits/calendar', element: <CalendarPage /> },

      // Sales & Bookings
      { path: 'quotations', element: <QuotationsPage /> },
      { path: 'quotations/new', element: <QuotationsPage /> },
      { path: 'reservations', element: <ReservationsPage /> },
      { path: 'bookings', element: <BookingsPage /> },
      { path: 'bookings/new', element: <BookingFormPage /> },
      { path: 'bookings/:id', element: <BookingDetailPage /> },
      { path: 'sales', element: <SalesTransactionsPage /> },
      { path: 'rentals', element: <RentalsPage /> },
      { path: 'cancellations', element: <CancellationsPage /> },

      // Finance
      { path: 'finance', element: <FinanceOverviewPage /> },
      { path: 'finance/payments', element: <PaymentsPage /> },
      { path: 'finance/receipts', element: <PaymentsPage receiptsOnly /> },
      { path: 'finance/installments', element: <InstallmentsPage /> },
      { path: 'finance/outstanding', element: <InstallmentsPage overdueOnly /> },
      { path: 'finance/refunds', element: <RefundsPage /> },
      { path: 'finance/expenses', element: <ExpensesPage /> },
      { path: 'finance/commissions', element: <CommissionsPage /> },

      // Team
      { path: 'employees', element: <EmployeesPage /> },
      { path: 'agents', element: <AgentsPage /> },
      { path: 'teams', element: <TeamsPage /> },
      { path: 'targets', element: <TargetsPage /> },
      { path: 'performance', element: <TargetsPage /> },

      // Marketing
      { path: 'marketing/campaigns', element: <CampaignsPage /> },
      { path: 'marketing/sources', element: <LeadSourcesPage /> },
      { path: 'marketing/performance', element: <MarketingPerformancePage /> },

      // Documents
      { path: 'documents', element: <DocumentsPage /> },
      { path: 'documents/templates', element: <DocumentTemplatesPage /> },
      { path: 'documents/expiry', element: <DocumentsPage expiryOnly /> },

      // Tasks, Calendar, Notifications
      { path: 'tasks', element: <TasksPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'notifications', element: <NotificationsPage /> },

      // Reports
      { path: 'reports', element: <ReportsPage /> },
      { path: 'reports/sales', element: <ReportsPage defaultReport="sales" /> },
      { path: 'reports/leads', element: <ReportsPage defaultReport="leads" /> },
      { path: 'reports/properties', element: <ReportsPage defaultReport="properties" /> },
      { path: 'reports/finance', element: <ReportsPage defaultReport="finance" /> },
      { path: 'reports/agents', element: <ReportsPage defaultReport="agents" /> },
      { path: 'reports/marketing', element: <ReportsPage defaultReport="marketing" /> },
      { path: 'reports/site-visits', element: <ReportsPage defaultReport="site-visits" /> },
      { path: 'reports/custom', element: <ReportsPage defaultReport="custom" /> },

      // Settings
      { path: 'settings', element: <SettingsPage section="business" /> },
      { path: 'settings/business', element: <SettingsPage section="business" /> },
      { path: 'settings/branches', element: <SettingsPage section="branches" /> },
      { path: 'settings/users', element: <SettingsPage section="users" /> },
      { path: 'settings/configuration', element: <SettingsPage section="configuration" /> },
      { path: 'settings/appearance', element: <SettingsPage section="appearance" /> },
      { path: 'settings/import-export', element: <SettingsPage section="import-export" /> },
      { path: 'settings/backup', element: <SettingsPage section="backup" /> },
      { path: 'settings/activity', element: <ActivityCentrePage /> },
      { path: 'settings/reset', element: <SettingsPage section="reset" /> },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
