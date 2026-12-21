import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import type { CancellationRequest, RentalTransaction } from '@/types/models';
import { formatDate } from '@/utils/format';
import { formatINR } from '@/utils/money';

export function SalesTransactionsPage() {
  const navigate = useNavigate();
  const bookings = useLiveQuery(() => db.bookings.filter((b) => b.status !== 'Cancelled').toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers]);
  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p.title])), [properties]);

  const columns = useMemo<ColumnDef<(typeof bookings)[number], unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Txn / Booking #' },
      { id: 'cust', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
      { id: 'prop', header: 'Property', accessorFn: (r) => propMap.get(r.propertyId) ?? '—' },
      { accessorKey: 'bookingDate', header: 'Booking Date', cell: ({ row }) => formatDate(row.original.bookingDate) },
      { accessorKey: 'actualRegistrationDate', header: 'Registered On', cell: ({ row }) => formatDate(row.original.actualRegistrationDate) },
      { accessorKey: 'finalValuePaise', header: 'Sale Value', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.finalValuePaise)}</span> },
      { accessorKey: 'registrationStatus', header: 'Registration', cell: ({ row }) => <StatusBadge status={row.original.registrationStatus} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [custMap, propMap]
  );

  return (
    <div>
      <PageHeader
        title="Sales Transactions"
        subtitle="Track confirmed bookings through sale agreement, registration & possession"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Sales Transactions' }]}
      />
      <DataTable data={bookings} columns={columns} onRowClick={(r) => navigate(`/bookings/${r.id}`)} />
    </div>
  );
}

export function RentalsPage() {
  const rentals = useLiveQuery(() => db.rentals.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers]);
  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p.title])), [properties]);

  const columns = useMemo<ColumnDef<RentalTransaction, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Rental #' },
      { id: 'tenant', header: 'Tenant', accessorFn: (r) => custMap.get(r.tenantId) ?? '—' },
      { id: 'prop', header: 'Property', accessorFn: (r) => propMap.get(r.propertyId) ?? '—' },
      { accessorKey: 'startDate', header: 'Start', cell: ({ row }) => formatDate(row.original.startDate) },
      { accessorKey: 'endDate', header: 'End', cell: ({ row }) => formatDate(row.original.endDate) },
      { accessorKey: 'monthlyRentPaise', header: 'Monthly Rent', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.monthlyRentPaise)}</span> },
      { accessorKey: 'securityDepositPaise', header: 'Deposit (Refundable)', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.securityDepositPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [custMap, propMap]
  );

  return (
    <div>
      <PageHeader
        title="Rental Transactions"
        subtitle="Active leases & agreements — refundable security deposits are tracked separately from rental income"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Rentals' }]}
      />
      <DataTable data={rentals} columns={columns} />
    </div>
  );
}

export function CancellationsPage() {
  const cancellations = useLiveQuery(() => db.cancellations.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers]);

  const columns = useMemo<ColumnDef<CancellationRequest, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Request #' },
      { id: 'cust', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
      { accessorKey: 'reason', header: 'Reason' },
      { accessorKey: 'requestedDate', header: 'Requested', cell: ({ row }) => formatDate(row.original.requestedDate) },
      { accessorKey: 'totalPaidPaise', header: 'Total Paid', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.totalPaidPaise)}</span> },
      { accessorKey: 'cancellationChargePaise', header: 'Charges', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.cancellationChargePaise)}</span> },
      { accessorKey: 'eligibleRefundPaise', header: 'Eligible Refund', cell: ({ row }) => <span className="tabular-nums font-bold text-[var(--danger)]">{formatINR(row.original.eligibleRefundPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [custMap]
  );

  return (
    <div>
      <PageHeader
        title="Cancellation Requests"
        subtitle="Preserve full financial audit history and calculate eligible refunds based on cancellation policy"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Cancellations' }]}
      />
      <DataTable data={cancellations} columns={columns} />
    </div>
  );
}
