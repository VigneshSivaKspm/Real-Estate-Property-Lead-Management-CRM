import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { FileDown, KeyRound, Plus } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { calculateQuotationTotals } from '@/services/business/calculations';
import { generateDocumentPDF } from '@/services/export/exportService';
import { useAppStore } from '@/stores/appStore';
import type { Quotation } from '@/types/models';
import { createId, formatDate, nowISO, todayISO } from '@/utils/format';
import { formatINR, rupeesToPaise } from '@/utils/money';

export function QuotationsPage() {
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [modalOpen, setModalOpen] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [discountPct, setDiscountPct] = useState(2);
  const [taxPct, setTaxPct] = useState(5);
  const [parkingRupees, setParkingRupees] = useState(150000);

  const quotations = useLiveQuery(() => db.quotations.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const businessProfile = useLiveQuery(() => db.businessProfile.get('default'), []);
  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p])), [properties]);

  const selectedProp = properties.find((p) => p.id === propertyId) ?? properties[0];
  const calc = useMemo(() => {
    if (!selectedProp) return null;
    const area = selectedProp.builtUpAreaSqft || selectedProp.landAreaSqft;
    return calculateQuotationTotals({
      pricingAreaSqft: area,
      ratePerSqftPaise: Math.round(selectedProp.askingPricePaise / Math.max(1, area)),
      fixedBasePricePaise: selectedProp.askingPricePaise,
      discountType: 'Percentage',
      discountValue: discountPct,
      parkingChargePaise: rupeesToPaise(parkingRupees),
      registrationEstimatePaise: selectedProp.registrationEstimatePaise ?? 0,
      taxPct,
    });
  }, [selectedProp, discountPct, taxPct, parkingRupees]);

  const handleCreate = async () => {
    const cust = customers.find((c) => c.id === customerId) ?? customers[0];
    if (!cust || !selectedProp || !calc) return;
    const refNo = await nextRefNumber('QT');
    const id = createId();
    const ts = nowISO();
    const qDate = todayISO();
    await db.quotations.add({
      id,
      refNo,
      customerId: cust.id,
      customerName: cust.fullName,
      customerPhone: cust.phone,
      propertyId: selectedProp.id,
      projectId: selectedProp.projectId,
      branchId: selectedProp.branchId,
      quotationDate: qDate,
      validUntil: format(addDays(new Date(), 15), 'yyyy-MM-dd'),
      pricingAreaSqft: selectedProp.builtUpAreaSqft || selectedProp.landAreaSqft,
      ratePerSqftPaise: selectedProp.pricePerSqftPaise,
      basePricePaise: calc.basePricePaise,
      discountType: 'Percentage',
      discountValue: discountPct,
      discountAmountPaise: calc.discountAmountPaise,
      registrationEstimatePaise: selectedProp.registrationEstimatePaise ?? 0,
      maintenanceChargePaise: 0,
      parkingChargePaise: rupeesToPaise(parkingRupees),
      developmentChargePaise: 0,
      brokeragePaise: 0,
      taxPct,
      taxAmountPaise: calc.taxAmountPaise,
      lineItems: [],
      totalAmountPaise: calc.totalAmountPaise,
      status: 'Issued',
      assignedEmployeeId: activeUserId,
      terms: businessProfile?.quotationTerms,
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'QUOTATION_CREATED',
      entityType: 'quotation',
      entityId: id,
      entityRef: refNo,
      description: `Created quotation ${refNo} for ${cust.fullName} (${formatINR(calc.totalAmountPaise)})`,
    });
    toast.success(`Quotation ${refNo} created`);
    setModalOpen(false);
  };

  const downloadPDF = (q: Quotation) => {
    const prop = propMap.get(q.propertyId);
    generateDocumentPDF({
      docTitle: 'Property Quotation',
      docRef: q.refNo,
      date: q.quotationDate,
      partyTitle: 'Prepared For',
      partyLines: [
        q.customerName,
        `Phone: ${q.customerPhone}`,
        `Valid Until: ${formatDate(q.validUntil)}`,
      ],
      details: [
        { label: 'Property', value: prop ? `${prop.title} (${prop.refNo})` : q.propertyId },
        { label: 'Location', value: prop ? `${prop.areaName}, ${prop.city}` : '—' },
        { label: 'Pricing Area', value: `${q.pricingAreaSqft.toLocaleString('en-IN')} sq.ft` },
        { label: 'Rate / Sq.Ft.', value: formatINR(q.ratePerSqftPaise) },
        { label: 'Status', value: q.status },
      ],
      lineItems: [
        { label: 'Base Property Price', value: formatINR(q.basePricePaise) },
        { label: 'Less: Discount', value: `- ${formatINR(q.discountAmountPaise)}` },
        { label: 'Parking / Additional Charges', value: formatINR(q.parkingChargePaise + q.developmentChargePaise) },
        { label: `Applicable Tax (${q.taxPct}% - Demo Configurable)`, value: formatINR(q.taxAmountPaise) },
        { label: 'Est. Registration Charges (Indicative)', value: formatINR(q.registrationEstimatePaise) },
      ],
      totalLabel: 'TOTAL QUOTATION VALUE',
      totalPaise: q.totalAmountPaise,
      notes: q.terms,
      filename: `${q.refNo}.pdf`,
      businessProfile,
    });
    toast.success(`Downloaded ${q.refNo}.pdf`);
  };

  const columns = useMemo<ColumnDef<Quotation, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Quote #' },
      { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => <span className="font-semibold">{row.original.customerName}</span> },
      {
        id: 'property',
        header: 'Property',
        accessorFn: (r) => propMap.get(r.propertyId)?.title ?? '—',
        cell: ({ row }) => <span className="max-w-[200px] truncate block">{propMap.get(row.original.propertyId)?.title ?? '—'}</span>,
      },
      { accessorKey: 'quotationDate', header: 'Date', cell: ({ row }) => formatDate(row.original.quotationDate) },
      { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ row }) => formatDate(row.original.validUntil) },
      { accessorKey: 'basePricePaise', header: 'Base Price', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.basePricePaise)}</span> },
      { accessorKey: 'discountAmountPaise', header: 'Discount', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.discountAmountPaise)}</span> },
      { accessorKey: 'totalAmountPaise', header: 'Total Quote', cell: ({ row }) => <span className="tabular-nums font-bold text-[var(--primary)]">{formatINR(row.original.totalAmountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => downloadPDF(row.original)}
              className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]"
              title="Download PDF"
            >
              <FileDown className="h-3 w-3" /> PDF
            </button>
            <button
              type="button"
              onClick={() => navigate(`/bookings/new?propertyId=${row.original.propertyId}&customerId=${row.original.customerId ?? ''}`)}
              className="crm-btn crm-btn-primary py-1 px-2 text-[11px]"
              title="Convert to Booking"
            >
              <KeyRound className="h-3 w-3" /> Book
            </button>
          </div>
        ),
      },
    ],
    [propMap, navigate]
  );

  return (
    <div>
      <PageHeader
        title="Property Quotations"
        subtitle="Generate branded cost-sheet proposals — quotations are not recorded payments or recognized revenue"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Quotations' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> New Quotation
          </button>
        }
      />

      <DataTable data={quotations} columns={columns} searchPlaceholder="Search quote #, customer..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Property Quotation"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleCreate} className="crm-btn crm-btn-primary">Issue Quotation</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="crm-label">Customer</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="crm-input">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.phone})</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Property</label>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="crm-input">
              {properties.filter((p) => p.status !== 'Archived').map((p) => <option key={p.id} value={p.id}>{p.title} ({formatINR(p.askingPricePaise)})</option>)}
            </select>
          </div>
          <div className="grid gap-3 grid-cols-3">
            <div>
              <label className="crm-label">Discount (%)</label>
              <input type="number" step="0.5" value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="crm-input tabular-nums" />
            </div>
            <div>
              <label className="crm-label">Tax (% Demo)</label>
              <input type="number" step="0.5" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className="crm-input tabular-nums" />
            </div>
            <div>
              <label className="crm-label">Parking (₹)</label>
              <input type="number" value={parkingRupees} onChange={(e) => setParkingRupees(Number(e.target.value))} className="crm-input tabular-nums" />
            </div>
          </div>
          {calc && (
            <div className="rounded-lg bg-[var(--surface-muted)] p-3 space-y-1 text-xs tabular-nums">
              <div className="flex justify-between"><span>Base Price</span><span>{formatINR(calc.basePricePaise)}</span></div>
              <div className="flex justify-between"><span>Discount</span><span>- {formatINR(calc.discountAmountPaise)}</span></div>
              <div className="flex justify-between"><span>Tax ({taxPct}%)</span><span>{formatINR(calc.taxAmountPaise)}</span></div>
              <div className="flex justify-between"><span>Additional + Est. Reg</span><span>{formatINR(calc.additionalChargesPaise)}</span></div>
              <div className="flex justify-between pt-1.5 border-t border-[var(--border)] font-bold text-sm text-[var(--primary)]">
                <span>Total Quotation</span><span>{formatINR(calc.totalAmountPaise)}</span>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
