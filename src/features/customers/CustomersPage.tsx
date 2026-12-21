import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TAMIL_NADU_CITIES } from '@/config/constants';
import { db, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { Customer } from '@/types/models';
import { createId, formatDate, normalizeIndianPhone, nowISO } from '@/utils/format';
import { formatINR } from '@/utils/money';

export function CustomersPage() {
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const [modalOpen, setModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Salem');
  const [customerType, setCustomerType] = useState<Customer['customerType']>('Buyer');

  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];

  const enriched = useMemo(
    () =>
      customers.map((c) => {
        const custBookings = bookings.filter((b) => b.customerId === c.id && b.status !== 'Cancelled');
        const totalValue = custBookings.reduce((s, b) => s + b.finalValuePaise, 0);
        const totalPaid = payments
          .filter((p) => p.customerId === c.id && p.status === 'Confirmed')
          .reduce((s, p) => s + p.amountPaise, 0);
        return {
          ...c,
          activeBookings: custBookings.length,
          totalValuePaise: totalValue,
          outstandingPaise: Math.max(0, totalValue - totalPaid),
        };
      }),
    [customers, bookings, payments]
  );

  const handleAdd = async () => {
    if (!fullName.trim() || !phone.trim()) {
      toast.error('Name and mobile number are required');
      return;
    }
    const refNo = await nextRefNumber('CUST');
    const ts = nowISO();
    await db.customers.add({
      id: createId(),
      refNo,
      fullName: fullName.trim(),
      phone: phone.trim(),
      normalizedPhone: normalizeIndianPhone(phone),
      email: email.trim() || undefined,
      address: `${city}, Tamil Nadu`,
      city,
      district: city,
      customerType,
      preferredComm: 'Phone',
      assignedEmployeeId: activeUserId,
      shortlistedPropertyIds: [],
      tags: ['Direct'],
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    toast.success(`Customer ${refNo} created`);
    setFullName('');
    setPhone('');
    setEmail('');
    setModalOpen(false);
  };

  type Row = (typeof enriched)[number];
  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'ID' },
      {
        accessorKey: 'fullName',
        header: 'Customer',
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.fullName}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">{row.original.phone}</div>
          </div>
        ),
      },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'customerType', header: 'Type' },
      { accessorKey: 'activeBookings', header: 'Bookings' },
      {
        accessorKey: 'totalValuePaise',
        header: 'Total Value',
        cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalValuePaise)}</span>,
      },
      {
        accessorKey: 'outstandingPaise',
        header: 'Outstanding',
        cell: ({ row }) => (
          <span className={`tabular-nums font-semibold ${row.original.outstandingPaise > 0 ? 'text-[var(--warning)]' : 'text-[var(--success)]'}`}>
            {formatINR(row.original.outstandingPaise)}
          </span>
        ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    []
  );

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Centralized buyer, seller, tenant, landlord & investor database with transaction totals"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Customers' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Add Customer
          </button>
        }
      />

      <DataTable
        data={enriched}
        columns={columns}
        searchPlaceholder="Search customer name, phone, city..."
        onRowClick={(r) => navigate(`/customers/${r.id}`)}
        exportFilename="leo-customers"
        exportColumns={[
          { header: 'Customer ID', key: 'refNo', width: 15 },
          { header: 'Name', key: 'fullName', width: 25 },
          { header: 'Phone', key: 'phone', width: 15 },
          { header: 'City', key: 'city', width: 14 },
          { header: 'Type', key: 'customerType', width: 14 },
          { header: 'Total Value (INR)', key: 'total', width: 16 },
        ]}
        mapExportRow={(r) => ({
          refNo: r.refNo,
          fullName: r.fullName,
          phone: r.phone,
          city: r.city,
          customerType: r.customerType,
          total: r.totalValuePaise / 100,
        })}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Customer"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleAdd} className="crm-btn crm-btn-primary">Save Customer</button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="crm-label">Full Name *</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Mobile Number *</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">City</label>
            <select value={city} onChange={(e) => setCity(e.target.value)} className="crm-input">
              {TAMIL_NADU_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Customer Type</label>
            <select value={customerType} onChange={(e) => setCustomerType(e.target.value as Customer['customerType'])} className="crm-input">
              {['Buyer', 'Seller', 'Tenant', 'Landlord', 'Investor', 'Existing customer'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const customer = useLiveQuery(() => (id ? db.customers.get(id) : undefined), [id]);
  const bookings = useLiveQuery(() => (id ? db.bookings.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const payments = useLiveQuery(() => (id ? db.payments.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const docs = useLiveQuery(() => (id ? db.documents.where('entityId').equals(id).toArray() : []), [id]) ?? [];

  if (!customer) {
    return <EmptyState title="Customer not found" action={<Link to="/customers" className="crm-btn crm-btn-primary">Back</Link>} />;
  }

  return (
    <div>
      <PageHeader
        title={customer.fullName}
        subtitle={`${customer.refNo} • ${customer.customerType} • ${customer.phone}`}
        breadcrumbs={[{ label: 'Customers', to: '/customers' }, { label: customer.refNo }]}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="crm-card p-4 space-y-2 text-xs">
          <h3 className="font-bold text-sm">Profile</h3>
          <div><strong>Email:</strong> {customer.email ?? '—'}</div>
          <div><strong>City:</strong> {customer.city}</div>
          <div><strong>Occupation:</strong> {customer.occupation ?? '—'}</div>
          <div><strong>Requirement:</strong> {customer.requirementSummary ?? '—'}</div>
          <div><strong>Status:</strong> <StatusBadge status={customer.status} /></div>
        </div>
        <div className="crm-card p-4 lg:col-span-2">
          <h3 className="font-bold text-sm mb-2">Bookings ({bookings.length})</h3>
          {bookings.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No bookings linked.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {bookings.map((b) => (
                <Link key={b.id} to={`/bookings/${b.id}`} className="flex justify-between items-center py-2 text-xs hover:bg-[var(--surface-muted)] px-2 rounded">
                  <div>
                    <div className="font-semibold">{b.refNo}</div>
                    <div className="text-[var(--text-secondary)]">{formatDate(b.bookingDate)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold tabular-nums">{formatINR(b.finalValuePaise)}</div>
                    <StatusBadge status={b.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
          <h3 className="font-bold text-sm mt-5 mb-2">Payments ({payments.length})</h3>
          {payments.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No payments recorded.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {payments.map((p) => (
                <div key={p.id} className="flex justify-between items-center py-2 text-xs">
                  <div>
                    <div className="font-semibold">{p.receiptNo} • {p.category}</div>
                    <div className="text-[var(--text-secondary)]">{formatDate(p.paymentDate)} • {p.method}</div>
                  </div>
                  <div className="font-bold tabular-nums">{formatINR(p.amountPaise)}</div>
                </div>
              ))}
            </div>
          )}
          <h3 className="font-bold text-sm mt-5 mb-2">Documents ({docs.length})</h3>
          {docs.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No documents uploaded.</p>
          ) : (
            <div className="space-y-1 text-xs">
              {docs.map((d) => (
                <div key={d.id} className="flex justify-between py-1">
                  <span>{d.title}</span>
                  <StatusBadge status={d.verificationStatus} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
