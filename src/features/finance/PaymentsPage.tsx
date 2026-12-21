import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Receipt, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PAYMENT_CATEGORIES, PAYMENT_METHODS } from '@/config/constants';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { generateDocumentPDF } from '@/services/export/exportService';
import { useAppStore } from '@/stores/appStore';
import type { Payment, PaymentCategory, PaymentMethod } from '@/types/models';
import { createId, formatDate, nowISO, todayISO } from '@/utils/format';
import { formatINR, rupeesToPaise } from '@/utils/money';

export function PaymentsPage({ receiptsOnly = false }: { receiptsOnly?: boolean }) {
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [modalOpen, setModalOpen] = useState(false);

  const [bookingId, setBookingId] = useState('');
  const [amountRupees, setAmountRupees] = useState(250000);
  const [category, setCategory] = useState<PaymentCategory>('Installment');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [transactionRef, setTransactionRef] = useState('');

  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const businessProfile = useLiveQuery(() => db.businessProfile.get('default'), []);

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p])), [properties]);
  const bkgMap = useMemo(() => new Map(bookings.map((b) => [b.id, b])), [bookings]);

  const rows = useMemo(
    () => (receiptsOnly ? payments.filter((p) => p.status === 'Confirmed') : payments),
    [payments, receiptsOnly]
  );

  const handleRecordPayment = async () => {
    const bkg = bookings.find((b) => b.id === bookingId) ?? bookings[0];
    if (!bkg || amountRupees <= 0) {
      toast.error('Select a booking and enter a positive payment amount');
      return;
    }
    const refNo = await nextRefNumber('PAY');
    const receiptNo = await nextRefNumber('REC');
    const id = createId();
    const ts = nowISO();
    const amountPaise = rupeesToPaise(amountRupees);
    await db.payments.add({
      id,
      refNo,
      receiptNo,
      customerId: bkg.customerId,
      bookingId: bkg.id,
      propertyId: bkg.propertyId,
      category,
      amountPaise,
      paymentDate: todayISO(),
      method,
      transactionRef: transactionRef || undefined,
      receivedById: activeUserId,
      branchId: bkg.branchId,
      status: 'Confirmed',
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'PAYMENT_RECORDED',
      entityType: 'payment',
      entityId: id,
      entityRef: receiptNo,
      description: `Recorded demo payment ${receiptNo} (${formatINR(amountPaise)}) via ${method}`,
    });
    toast.success(`Payment recorded — Receipt ${receiptNo} (Demo only, no real money transferred)`);
    setTransactionRef('');
    setModalOpen(false);
  };

  const handleReverse = async (p: Payment) => {
    await db.payments.update(p.id, { status: 'Reversed', reversalReason: 'Reversed by operator in demo', updatedAt: nowISO() });
    toast.success(`Payment ${p.receiptNo} marked as Reversed`);
  };

  const handleReceiptPDF = (p: Payment) => {
    const cust = custMap.get(p.customerId);
    const prop = propMap.get(p.propertyId);
    generateDocumentPDF({
      docTitle: 'Payment Receipt',
      docRef: p.receiptNo,
      date: p.paymentDate,
      partyTitle: 'Received From',
      partyLines: [cust?.fullName ?? '—', cust?.phone ?? '', cust?.city ?? ''],
      details: [
        { label: 'Payment ID', value: p.refNo },
        { label: 'Booking Reference', value: bkgMap.get(p.bookingId ?? '')?.refNo ?? '—' },
        { label: 'Property', value: prop ? `${prop.title} (${prop.refNo})` : '—' },
        { label: 'Category', value: p.category },
        { label: 'Payment Method', value: p.method },
        { label: 'Transaction Ref', value: p.transactionRef ?? '—' },
        { label: 'Status', value: p.status },
      ],
      totalLabel: 'AMOUNT RECEIVED (DEMO)',
      totalPaise: p.amountPaise,
      notes: businessProfile?.receiptFooter,
      filename: `${p.receiptNo}.pdf`,
      businessProfile,
    });
    toast.success(`Downloaded receipt ${p.receiptNo}.pdf`);
  };

  const columns = useMemo<ColumnDef<Payment, unknown>[]>(
    () => [
      { accessorKey: 'receiptNo', header: 'Receipt #' },
      { id: 'cust', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId)?.fullName ?? '—' },
      { id: 'bkg', header: 'Booking', accessorFn: (r) => bkgMap.get(r.bookingId ?? '')?.refNo ?? '—' },
      { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'method', header: 'Method' },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-bold text-[var(--primary)]">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => handleReceiptPDF(row.original)} className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]">
              <Receipt className="h-3 w-3" /> Receipt
            </button>
            {!receiptsOnly && row.original.status === 'Confirmed' && (
              <button type="button" onClick={() => handleReverse(row.original)} className="crm-btn crm-btn-ghost py-1 px-2 text-[11px] text-[var(--danger)]" title="Reverse payment">
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        ),
      },
    ],
    [custMap, bkgMap, receiptsOnly]
  );

  return (
    <div>
      <PageHeader
        title={receiptsOnly ? 'Payment Receipts' : 'Payment Collections'}
        subtitle="Immutable ledger — confirmed records use reversal entries rather than silent deletion (no real payment gateway)"
        breadcrumbs={[{ label: 'Finance', to: '/finance' }, { label: receiptsOnly ? 'Receipts' : 'Payments' }]}
        actions={
          !receiptsOnly && (
            <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
              <Plus className="h-3.5 w-3.5" /> Record Payment
            </button>
          )
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search receipt #, customer..."
        exportFilename="leo-payments"
        exportColumns={[
          { header: 'Receipt #', key: 'receiptNo', width: 15 },
          { header: 'Customer', key: 'customer', width: 22 },
          { header: 'Date', key: 'date', width: 14 },
          { header: 'Category', key: 'category', width: 18 },
          { header: 'Method', key: 'method', width: 14 },
          { header: 'Amount (INR)', key: 'amount', width: 15 },
          { header: 'Status', key: 'status', width: 14 },
        ]}
        mapExportRow={(p) => ({
          receiptNo: p.receiptNo,
          customer: custMap.get(p.customerId)?.fullName ?? '—',
          date: p.paymentDate,
          category: p.category,
          method: p.method,
          amount: p.amountPaise / 100,
          status: p.status,
        })}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Demo Payment"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleRecordPayment} className="crm-btn crm-btn-primary">Record &amp; Issue Receipt</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="crm-label">Booking</label>
            <select value={bookingId} onChange={(e) => setBookingId(e.target.value)} className="crm-input">
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>{b.refNo} — {custMap.get(b.customerId)?.fullName ?? ''}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 grid-cols-2">
            <div>
              <label className="crm-label">Amount (₹)</label>
              <input type="number" value={amountRupees} onChange={(e) => setAmountRupees(Number(e.target.value))} className="crm-input tabular-nums" />
            </div>
            <div>
              <label className="crm-label">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as PaymentCategory)} className="crm-input">
                {PAYMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="crm-input">
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Transaction Ref</label>
              <input value={transactionRef} onChange={(e) => setTransactionRef(e.target.value)} className="crm-input" placeholder="UTR / Cheque #" />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
