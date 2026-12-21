import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { db } from '@/database/db';
import { exportTableToPDF, exportToCSV, exportToExcel, type ExportColumn } from '@/services/export/exportService';
import { formatINR } from '@/utils/money';

type ReportKey = 'sales' | 'leads' | 'properties' | 'finance' | 'agents' | 'marketing' | 'site-visits' | 'custom';

export function ReportsPage({ defaultReport = 'sales' }: { defaultReport?: ReportKey }) {
  const [report, setReport] = useState<ReportKey>(defaultReport);

  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const agents = useLiveQuery(() => db.agents.toArray(), []) ?? [];
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];
  const visits = useLiveQuery(() => db.siteVisits.toArray(), []) ?? [];
  const businessProfile = useLiveQuery(() => db.businessProfile.get('default'), []);

  const reportData = useMemo((): { title: string; columns: ExportColumn[]; rows: Record<string, unknown>[] } => {
    switch (report) {
      case 'leads':
        return {
          title: 'Lead Acquisition & Conversion Report',
          columns: [
            { header: 'Lead ID', key: 'refNo', width: 15 },
            { header: 'Name', key: 'fullName', width: 22 },
            { header: 'Source', key: 'source', width: 18 },
            { header: 'City', key: 'city', width: 14 },
            { header: 'Stage', key: 'stage', width: 20 },
            { header: 'Priority', key: 'priority', width: 10 },
            { header: 'Score', key: 'score', width: 10 },
          ],
          rows: leads.map((l) => ({ refNo: l.refNo, fullName: l.fullName, source: l.source, city: l.city, stage: l.stage, priority: l.priority, score: l.leadScore })),
        };
      case 'properties':
        return {
          title: 'Property Inventory Valuation Report',
          columns: [
            { header: 'Property ID', key: 'refNo', width: 15 },
            { header: 'Title', key: 'title', width: 30 },
            { header: 'Category', key: 'category', width: 14 },
            { header: 'City', key: 'city', width: 14 },
            { header: 'Price', key: 'price', width: 16 },
            { header: 'Status', key: 'status', width: 16 },
          ],
          rows: properties.map((p) => ({ refNo: p.refNo, title: p.title, category: p.category, city: p.city, price: formatINR(p.askingPricePaise), status: p.status })),
        };
      case 'finance':
        return {
          title: 'Payment Collections Report',
          columns: [
            { header: 'Receipt #', key: 'receiptNo', width: 15 },
            { header: 'Date', key: 'paymentDate', width: 14 },
            { header: 'Category', key: 'category', width: 18 },
            { header: 'Method', key: 'method', width: 14 },
            { header: 'Amount', key: 'amount', width: 16 },
            { header: 'Status', key: 'status', width: 14 },
          ],
          rows: payments.map((p) => ({ receiptNo: p.receiptNo, paymentDate: p.paymentDate, category: p.category, method: p.method, amount: formatINR(p.amountPaise), status: p.status })),
        };
      case 'agents':
        return {
          title: 'Agent & Broker Roster Report',
          columns: [
            { header: 'Agent ID', key: 'refNo', width: 15 },
            { header: 'Name', key: 'name', width: 22 },
            { header: 'Type', key: 'agentType', width: 18 },
            { header: 'Territory', key: 'territory', width: 16 },
            { header: 'Rate %', key: 'rate', width: 10 },
            { header: 'Status', key: 'status', width: 12 },
          ],
          rows: agents.map((a) => ({ refNo: a.refNo, name: a.name, agentType: a.agentType, territory: a.territory, rate: `${a.commissionPct}%`, status: a.status })),
        };
      case 'marketing':
        return {
          title: 'Marketing Campaign Report',
          columns: [
            { header: 'Campaign ID', key: 'refNo', width: 15 },
            { header: 'Name', key: 'name', width: 32 },
            { header: 'Platform', key: 'platform', width: 16 },
            { header: 'Budget', key: 'budget', width: 15 },
            { header: 'Spend', key: 'spend', width: 15 },
            { header: 'Status', key: 'status', width: 12 },
          ],
          rows: campaigns.map((c) => ({ refNo: c.refNo, name: c.name, platform: c.platform, budget: formatINR(c.budgetPaise), spend: formatINR(c.actualSpendPaise), status: c.status })),
        };
      case 'site-visits':
        return {
          title: 'Site Visit Activity Report',
          columns: [
            { header: 'Visit ID', key: 'refNo', width: 15 },
            { header: 'Visitor', key: 'visitorName', width: 22 },
            { header: 'Date', key: 'visitDate', width: 14 },
            { header: 'Location', key: 'meetingLocation', width: 24 },
            { header: 'Status', key: 'status', width: 14 },
          ],
          rows: visits.map((v) => ({ refNo: v.refNo, visitorName: v.visitorName, visitDate: v.visitDate, meetingLocation: v.meetingLocation, status: v.status })),
        };
      default:
        return {
          title: 'Sales & Bookings Report',
          columns: [
            { header: 'Booking #', key: 'refNo', width: 15 },
            { header: 'Date', key: 'bookingDate', width: 14 },
            { header: 'Final Value', key: 'finalValue', width: 16 },
            { header: 'Booking Amt', key: 'bookingAmt', width: 16 },
            { header: 'Registration', key: 'registrationStatus', width: 16 },
            { header: 'Status', key: 'status', width: 18 },
          ],
          rows: bookings.map((b) => ({ refNo: b.refNo, bookingDate: b.bookingDate, finalValue: formatINR(b.finalValuePaise), bookingAmt: formatINR(b.bookingAmountPaise), registrationStatus: b.registrationStatus, status: b.status })),
        };
    }
  }, [report, leads, properties, payments, agents, campaigns, visits, bookings]);

  const handlePDF = () => {
    exportTableToPDF({
      title: reportData.title,
      subtitle: `${reportData.rows.length} records reconciled from IndexedDB`,
      filename: `leo-report-${report}.pdf`,
      columns: reportData.columns,
      rows: reportData.rows,
      businessProfile,
    });
    toast.success('PDF report downloaded');
  };

  const handleExcel = async () => {
    await exportToExcel(`leo-report-${report}.xlsx`, report, reportData.columns, reportData.rows);
    toast.success('Excel report downloaded');
  };

  const handleCSV = () => {
    exportToCSV(`leo-report-${report}.csv`, reportData.columns, reportData.rows);
    toast.success('CSV report downloaded');
  };

  const tabs: { key: ReportKey; label: string }[] = [
    { key: 'sales', label: 'Sales' },
    { key: 'leads', label: 'Leads' },
    { key: 'properties', label: 'Properties' },
    { key: 'finance', label: 'Finance' },
    { key: 'agents', label: 'Agents' },
    { key: 'marketing', label: 'Marketing' },
    { key: 'site-visits', label: 'Site Visits' },
    { key: 'custom', label: 'Custom Builder' },
  ];

  return (
    <div>
      <PageHeader
        title="Reports & Analytics Centre"
        subtitle="Real-time reports reconciled with stored IndexedDB business records"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Reports' }]}
        actions={
          <>
            <button type="button" onClick={handleCSV} className="crm-btn crm-btn-secondary"><Download className="h-3.5 w-3.5" /> CSV</button>
            <button type="button" onClick={handleExcel} className="crm-btn crm-btn-secondary"><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</button>
            <button type="button" onClick={handlePDF} className="crm-btn crm-btn-primary"><FileDown className="h-3.5 w-3.5" /> PDF</button>
            <button type="button" onClick={() => window.print()} className="crm-btn crm-btn-secondary"><Printer className="h-3.5 w-3.5" /> Print</button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-1.5 no-print">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setReport(t.key)}
            className={`crm-btn py-1.5 text-xs ${report === t.key ? 'crm-btn-primary' : 'crm-btn-secondary'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="crm-card overflow-hidden">
        <div className="border-b border-[var(--border)] px-4 py-3 flex items-center justify-between">
          <h2 className="text-sm font-bold">{reportData.title}</h2>
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">{reportData.rows.length} rows</span>
        </div>
        <div className="overflow-x-auto max-h-[65vh]">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-[var(--surface-muted)] border-b border-[var(--border)]">
              <tr>
                {reportData.columns.map((c) => (
                  <th key={c.key} className="px-3 py-2.5 font-bold uppercase text-[10px] text-[var(--text-secondary)] whitespace-nowrap">
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {reportData.rows.slice(0, 100).map((row, idx) => (
                <tr key={idx} className="hover:bg-[var(--surface-muted)]/50">
                  {reportData.columns.map((c) => (
                    <td key={c.key} className="px-3 py-2 tabular-nums whitespace-nowrap">
                      {String(row[c.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
