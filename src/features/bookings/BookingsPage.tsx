import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, FileDown, Plus } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PAYMENT_METHODS } from '@/config/constants';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { calculateNetPaidForBooking } from '@/services/business/calculations';
import { generateDocumentPDF } from '@/services/export/exportService';
import { useAppStore } from '@/stores/appStore';
import type { Booking, PaymentMethod } from '@/types/models';
import { createId, formatDate, nowISO, todayISO } from '@/utils/format';
import { allocateInstallments, formatINR, percentOfPaise, rupeesToPaise } from '@/utils/money';

export function BookingsPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) ?? [];

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers]);
  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p.title])), [properties]);

  const enriched = useMemo(() => {
    return bookings
      .filter((b) => {
        if (activeBranchId !== 'ALL' && b.branchId !== activeBranchId) return false;
        if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
        return true;
      })
      .map((b) => {
        const paid = calculateNetPaidForBooking(b.id, payments, refunds);
        return {
          ...b,
          paidPaise: paid,
          outstandingPaise: Math.max(0, b.finalValuePaise - paid),
        };
      });
  }, [bookings, payments, refunds, activeBranchId, statusFilter]);

  type Row = (typeof enriched)[number];
  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Booking #' },
      { id: 'cust', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—', cell: ({ row }) => <span className="font-semibold">{custMap.get(row.original.customerId) ?? '—'}</span> },
      { id: 'prop', header: 'Property', accessorFn: (r) => propMap.get(r.propertyId) ?? '—', cell: ({ row }) => <span className="max-w-[200px] truncate block">{propMap.get(row.original.propertyId) ?? '—'}</span> },
      { accessorKey: 'bookingDate', header: 'Date', cell: ({ row }) => formatDate(row.original.bookingDate) },
      { accessorKey: 'finalValuePaise', header: 'Final Value', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.finalValuePaise)}</span> },
      { accessorKey: 'paidPaise', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-[var(--success)] font-semibold">{formatINR(row.original.paidPaise)}</span> },
      { accessorKey: 'outstandingPaise', header: 'Balance', cell: ({ row }) => <span className="tabular-nums text-[var(--warning)] font-semibold">{formatINR(row.original.outstandingPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: 'registrationStatus', header: 'Registration', cell: ({ row }) => <StatusBadge status={row.original.registrationStatus} /> },
    ],
    [custMap, propMap]
  );

  return (
    <div>
      <PageHeader
        title="Bookings"
        subtitle="End-to-end booking workflow with payment ledger reconciliation and installment schedules"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Bookings' }]}
        actions={
          <Link to="/bookings/new" className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> New Booking
          </Link>
        }
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        {['ALL', 'Pending approval', 'Confirmed', 'Agreement completed', 'Completed', 'Cancelled'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`crm-btn py-1.5 text-xs ${statusFilter === s ? 'crm-btn-primary' : 'crm-btn-secondary'}`}
          >
            {s === 'ALL' ? 'All Bookings' : s}
          </button>
        ))}
      </div>

      <DataTable
        data={enriched}
        columns={columns}
        searchPlaceholder="Search booking #, customer..."
        onRowClick={(r) => navigate(`/bookings/${r.id}`)}
        exportFilename="leo-bookings"
        exportColumns={[
          { header: 'Booking #', key: 'refNo', width: 15 },
          { header: 'Customer', key: 'customer', width: 22 },
          { header: 'Date', key: 'date', width: 14 },
          { header: 'Final Value (INR)', key: 'finalValue', width: 16 },
          { header: 'Paid (INR)', key: 'paid', width: 16 },
          { header: 'Balance (INR)', key: 'balance', width: 16 },
          { header: 'Status', key: 'status', width: 18 },
        ]}
        mapExportRow={(r) => ({
          refNo: r.refNo,
          customer: custMap.get(r.customerId) ?? '—',
          date: r.bookingDate,
          finalValue: r.finalValuePaise / 100,
          paid: r.paidPaise / 100,
          balance: r.outstandingPaise / 100,
          status: r.status,
        })}
      />
    </div>
  );
}

export function BookingFormPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);

  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const agents = useLiveQuery(() => db.agents.toArray(), []) ?? [];

  const [customerId, setCustomerId] = useState(searchParams.get('customerId') ?? '');
  const [propertyId, setPropertyId] = useState(searchParams.get('propertyId') ?? '');
  const [discountPct, setDiscountPct] = useState(2);
  const [taxPct, setTaxPct] = useState(5);
  const [advanceRupees, setAdvanceRupees] = useState(500000);
  const [installmentCount, setInstallmentCount] = useState(3);
  const [method, setMethod] = useState<PaymentMethod>('Bank transfer');
  const [agentId, setAgentId] = useState('');

  const availableProps = properties.filter((p) => p.status === 'Available' || p.status === 'Reserved' || p.id === propertyId);
  const selectedProp = availableProps.find((p) => p.id === propertyId) ?? availableProps[0];

  const agreedPaise = selectedProp?.askingPricePaise ?? 0;
  const discPaise = percentOfPaise(agreedPaise, discountPct);
  const taxPaise = percentOfPaise(agreedPaise - discPaise, taxPct);
  const finalValuePaise = agreedPaise - discPaise + taxPaise;

  const handleSubmit = async () => {
    const cust = customers.find((c) => c.id === customerId) ?? customers[0];
    if (!cust || !selectedProp) {
      toast.error('Select a valid customer and available property');
      return;
    }
    const dup = await db.bookings
      .where('propertyId')
      .equals(selectedProp.id)
      .filter((b) => b.status !== 'Cancelled')
      .first();
    if (dup) {
      toast.error(`This property already has active booking ${dup.refNo}`);
      return;
    }

    const refNo = await nextRefNumber('BKG');
    const payRef = await nextRefNumber('PAY');
    const recNo = await nextRefNumber('REC');
    const bkgId = createId();
    const ts = nowISO();
    const advancePaise = Math.min(finalValuePaise, rupeesToPaise(advanceRupees));

    await db.transaction(
      'rw',
      [db.bookings, db.properties, db.payments, db.installments, db.reservations, db.activityLogs],
      async () => {
        await db.bookings.add({
          id: bkgId,
          refNo,
          customerId: cust.id,
          propertyId: selectedProp.id,
          projectId: selectedProp.projectId,
          reservationId: searchParams.get('reservationId') || undefined,
          bookingDate: todayISO(),
          agreedPricePaise: agreedPaise,
          discountPaise: discPaise,
          additionalChargesPaise: 0,
          taxPct,
          taxAmountPaise: taxPaise,
          finalValuePaise,
          bookingAmountPaise: advancePaise,
          assignedEmployeeId: activeUserId,
          agentId: agentId || undefined,
          commissionPct: agentId ? 2 : 0,
          branchId: selectedProp.branchId,
          status: 'Confirmed',
          registrationStatus: 'Not started',
          createdAt: ts,
          updatedAt: ts,
          createdBy: activeUserId,
          updatedBy: activeUserId,
        });

        await db.properties.update(selectedProp.id, { status: 'Booked', updatedAt: ts });

        const resId = searchParams.get('reservationId');
        if (resId) {
          await db.reservations.update(resId, { status: 'Converted', convertedBookingId: bkgId, updatedAt: ts });
        }

        if (advancePaise > 0) {
          await db.payments.add({
            id: createId(),
            refNo: payRef,
            receiptNo: recNo,
            customerId: cust.id,
            bookingId: bkgId,
            propertyId: selectedProp.id,
            category: 'Booking advance',
            amountPaise: advancePaise,
            paymentDate: todayISO(),
            method,
            receivedById: activeUserId,
            branchId: selectedProp.branchId,
            status: 'Confirmed',
            createdAt: ts,
            updatedAt: ts,
            createdBy: activeUserId,
            updatedBy: activeUserId,
          });
        }

        const rem = Math.max(0, finalValuePaise - advancePaise);
        const chunks = allocateInstallments(rem, installmentCount);
        for (let i = 0; i < chunks.length; i++) {
          await db.installments.add({
            id: createId(),
            bookingId: bkgId,
            customerId: cust.id,
            installmentNumber: i + 1,
            name: `Installment ${i + 1}`,
            dueDate: format(addDays(new Date(), (i + 1) * 30), 'yyyy-MM-dd'),
            dueAmountPaise: chunks[i],
            paidAmountPaise: 0,
            status: 'Upcoming',
            branchId: selectedProp.branchId,
            createdAt: ts,
            updatedAt: ts,
            createdBy: activeUserId,
            updatedBy: activeUserId,
          });
        }

        await logActivity({
          userId: activeUserId,
          userName: activeUserName,
          action: 'BOOKING_CREATED',
          entityType: 'booking',
          entityId: bkgId,
          entityRef: refNo,
          description: `Created confirmed booking ${refNo} for ${cust.fullName} (${formatINR(finalValuePaise)})`,
        });
      }
    );

    toast.success(`Booking ${refNo} confirmed with ${installmentCount} installments`);
    navigate(`/bookings/${bkgId}`);
  };

  return (
    <div>
      <PageHeader
        title="Create New Booking"
        subtitle="Automatically locks property as Booked, records advance payment in ledger & generates reconciled installment plan"
        breadcrumbs={[{ label: 'Bookings', to: '/bookings' }, { label: 'New Booking' }]}
      />
      <div className="crm-card p-5 max-w-3xl space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="crm-label">Customer *</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="crm-input">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.phone})</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Property (Available / Reserved) *</label>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="crm-input">
              {availableProps.map((p) => <option key={p.id} value={p.id}>{p.title} ({formatINR(p.askingPricePaise)})</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Discount (%)</label>
            <input type="number" step="0.5" value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="crm-input tabular-nums" />
          </div>
          <div>
            <label className="crm-label">Tax (% Demo Configurable)</label>
            <input type="number" step="0.5" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className="crm-input tabular-nums" />
          </div>
          <div>
            <label className="crm-label">Initial Booking Payment (₹)</label>
            <input type="number" value={advanceRupees} onChange={(e) => setAdvanceRupees(Number(e.target.value))} className="crm-input tabular-nums" />
          </div>
          <div>
            <label className="crm-label">Payment Method</label>
            <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="crm-input">
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Installments for Balance</label>
            <input type="number" min={1} max={24} value={installmentCount} onChange={(e) => setInstallmentCount(Number(e.target.value))} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Agent / Broker (Optional)</label>
            <select value={agentId} onChange={(e) => setAgentId(e.target.value)} className="crm-input">
              <option value="">Direct Sale (No Agent)</option>
              {agents.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.commissionPct}%)</option>)}
            </select>
          </div>
        </div>

        <div className="rounded-lg bg-[var(--surface-muted)] p-3 text-xs space-y-1 tabular-nums">
          <div className="flex justify-between"><span>Agreed Price</span><span>{formatINR(agreedPaise)}</span></div>
          <div className="flex justify-between"><span>Discount ({discountPct}%)</span><span>- {formatINR(discPaise)}</span></div>
          <div className="flex justify-between"><span>Tax ({taxPct}%)</span><span>{formatINR(taxPaise)}</span></div>
          <div className="flex justify-between pt-1.5 border-t border-[var(--border)] font-bold text-sm text-[var(--primary)]">
            <span>Final Transaction Value</span><span>{formatINR(finalValuePaise)}</span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => navigate('/bookings')} className="crm-btn crm-btn-secondary">Cancel</button>
          <button type="button" onClick={handleSubmit} className="crm-btn crm-btn-primary">Confirm Booking</button>
        </div>
      </div>
    </div>
  );
}

export function BookingDetailPage() {
  const { id } = useParams();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const booking = useLiveQuery(() => (id ? db.bookings.get(id) : undefined), [id]);
  const customer = useLiveQuery(() => (booking ? db.customers.get(booking.customerId) : undefined), [booking?.customerId]);
  const property = useLiveQuery(() => (booking ? db.properties.get(booking.propertyId) : undefined), [booking?.propertyId]);
  const installments = useLiveQuery(() => (id ? db.installments.where('bookingId').equals(id).toArray() : []), [id]) ?? [];
  const payments = useLiveQuery(() => (id ? db.payments.where('bookingId').equals(id).toArray() : []), [id]) ?? [];
  const refunds = useLiveQuery(() => (id ? db.refunds.where('bookingId').equals(id).toArray() : []), [id]) ?? [];
  const businessProfile = useLiveQuery(() => db.businessProfile.get('default'), []);

  if (!booking) {
    return <EmptyState title="Booking not found" action={<Link to="/bookings" className="crm-btn crm-btn-primary">Back</Link>} />;
  }

  const netPaid = calculateNetPaidForBooking(booking.id, payments, refunds);
  const balance = Math.max(0, booking.finalValuePaise - netPaid);

  const handleDownloadPDF = () => {
    generateDocumentPDF({
      docTitle: 'Booking Confirmation',
      docRef: booking.refNo,
      date: booking.bookingDate,
      partyTitle: 'Customer',
      partyLines: [customer?.fullName ?? '—', customer?.phone ?? '', customer?.city ?? ''],
      details: [
        { label: 'Property', value: property ? `${property.title} (${property.refNo})` : '—' },
        { label: 'Booking Status', value: booking.status },
        { label: 'Registration Status', value: booking.registrationStatus },
        { label: 'Total Paid', value: formatINR(netPaid) },
        { label: 'Outstanding Balance', value: formatINR(balance) },
      ],
      lineItems: [
        { label: 'Agreed Price', value: formatINR(booking.agreedPricePaise) },
        { label: 'Discount', value: `- ${formatINR(booking.discountPaise)}` },
        { label: 'Tax (Demo Configurable)', value: formatINR(booking.taxAmountPaise) },
        { label: 'Additional Charges', value: formatINR(booking.additionalChargesPaise) },
      ],
      totalLabel: 'FINAL BOOKING VALUE',
      totalPaise: booking.finalValuePaise,
      filename: `${booking.refNo}-confirmation.pdf`,
      businessProfile,
    });
    toast.success('Booking confirmation PDF downloaded');
  };

  const handleMarkCompleted = async () => {
    const ts = nowISO();
    await db.bookings.update(booking.id, {
      status: 'Completed' as Booking['status'],
      registrationStatus: 'Registered',
      actualRegistrationDate: todayISO(),
      updatedAt: ts,
      updatedBy: activeUserId,
    });
    if (property) {
      await db.properties.update(property.id, { status: 'Sold', updatedAt: ts });
    }
    toast.success('Booking completed & property marked Sold');
  };

  return (
    <div>
      <PageHeader
        title={`Booking ${booking.refNo}`}
        subtitle={`${customer?.fullName ?? ''} • ${property?.title ?? ''}`}
        breadcrumbs={[{ label: 'Bookings', to: '/bookings' }, { label: booking.refNo }]}
        actions={
          <>
            <button type="button" onClick={handleDownloadPDF} className="crm-btn crm-btn-secondary">
              <FileDown className="h-3.5 w-3.5" /> Confirmation PDF
            </button>
            {booking.status !== 'Completed' && booking.status !== 'Cancelled' && (
              <button type="button" onClick={handleMarkCompleted} className="crm-btn crm-btn-primary">
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark Registered &amp; Sold
              </button>
            )}
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4 mb-4">
        {[
          { label: 'Final Value', value: formatINR(booking.finalValuePaise) },
          { label: 'Net Paid', value: formatINR(netPaid), cls: 'text-[var(--success)]' },
          { label: 'Outstanding', value: formatINR(balance), cls: 'text-[var(--warning)]' },
          { label: 'Status', badge: booking.status },
        ].map((k) => (
          <div key={k.label} className="crm-card p-3.5">
            <div className="text-[11px] text-[var(--text-secondary)]">{k.label}</div>
            {k.badge ? (
              <div className="mt-1"><StatusBadge status={k.badge} /></div>
            ) : (
              <div className={`mt-1 text-lg font-bold tabular-nums ${k.cls ?? ''}`}>{k.value}</div>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="crm-card p-4">
          <h3 className="text-sm font-bold mb-2">Installment Schedule ({installments.length})</h3>
          <div className="divide-y divide-[var(--border)] text-xs">
            {installments.map((inst) => (
              <div key={inst.id} className="flex items-center justify-between py-2">
                <div>
                  <div className="font-semibold">{inst.name}</div>
                  <div className="text-[var(--text-secondary)]">Due {formatDate(inst.dueDate)}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="font-bold">{formatINR(inst.dueAmountPaise)}</div>
                  <div className="text-[10px] text-[var(--success)]">Paid {formatINR(inst.paidAmountPaise)}</div>
                </div>
                <StatusBadge status={inst.status} />
              </div>
            ))}
          </div>
        </div>
        <div className="crm-card p-4">
          <h3 className="text-sm font-bold mb-2">Payment Ledger ({payments.length})</h3>
          <div className="divide-y divide-[var(--border)] text-xs">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2">
                <div>
                  <div className="font-semibold">{p.receiptNo} • {p.category}</div>
                  <div className="text-[var(--text-secondary)]">{formatDate(p.paymentDate)} • {p.method}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="font-bold text-[var(--success)]">{formatINR(p.amountPaise)}</div>
                  <StatusBadge status={p.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
