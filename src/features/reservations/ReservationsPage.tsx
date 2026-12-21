import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { KeyRound, Plus } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { Reservation } from '@/types/models';
import { createId, formatDate, nowISO, todayISO } from '@/utils/format';
import { formatINR, rupeesToPaise } from '@/utils/money';

export function ReservationsPage() {
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [modalOpen, setModalOpen] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [amountRupees, setAmountRupees] = useState(100000);
  const [validDays, setValidDays] = useState(7);

  const reservations = useLiveQuery(() => db.reservations.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers]);
  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p])), [properties]);

  const availableProps = properties.filter((p) => p.status === 'Available');

  const handleCreate = async () => {
    const cust = customers.find((c) => c.id === customerId) ?? customers[0];
    const prop = availableProps.find((p) => p.id === propertyId) ?? availableProps[0];
    if (!cust || !prop) {
      toast.error('Only Available properties can be reserved.');
      return;
    }
    const existingActive = await db.reservations.where('propertyId').equals(prop.id).filter((r) => r.status === 'Active').first();
    if (existingActive) {
      toast.error('This property already has an active reservation.');
      return;
    }
    const refNo = await nextRefNumber('RES');
    const id = createId();
    const ts = nowISO();
    await db.transaction('rw', db.reservations, db.properties, db.activityLogs, async () => {
      await db.reservations.add({
        id,
        refNo,
        customerId: cust.id,
        propertyId: prop.id,
        reservationDate: todayISO(),
        expiryDate: format(addDays(new Date(), validDays), 'yyyy-MM-dd'),
        agreedValuePaise: prop.askingPricePaise,
        reservationAmountPaise: rupeesToPaise(amountRupees),
        assignedEmployeeId: activeUserId,
        branchId: prop.branchId,
        status: 'Active',
        createdAt: ts,
        updatedAt: ts,
        createdBy: activeUserId,
        updatedBy: activeUserId,
      });
      await db.properties.update(prop.id, { status: 'Reserved', updatedAt: ts });
      await logActivity({
        userId: activeUserId,
        userName: activeUserName,
        action: 'RESERVATION_CREATED',
        entityType: 'reservation',
        entityId: id,
        entityRef: refNo,
        description: `Reserved ${prop.refNo} for ${cust.fullName}`,
      });
    });
    toast.success(`Reservation ${refNo} created & property locked as Reserved`);
    setModalOpen(false);
  };

  const columns = useMemo<ColumnDef<Reservation, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Reservation ID' },
      { id: 'cust', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
      { id: 'prop', header: 'Property', accessorFn: (r) => propMap.get(r.propertyId)?.title ?? '—' },
      { accessorKey: 'reservationDate', header: 'Reserved On', cell: ({ row }) => formatDate(row.original.reservationDate) },
      { accessorKey: 'expiryDate', header: 'Expires On', cell: ({ row }) => formatDate(row.original.expiryDate) },
      { accessorKey: 'reservationAmountPaise', header: 'Token Amount', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.reservationAmountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'act',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'Active' ? (
            <button
              type="button"
              onClick={() => navigate(`/bookings/new?propertyId=${row.original.propertyId}&customerId=${row.original.customerId}&reservationId=${row.original.id}`)}
              className="crm-btn crm-btn-primary py-1 px-2 text-[11px]"
            >
              <KeyRound className="h-3 w-3" /> Convert to Booking
            </button>
          ) : null,
      },
    ],
    [custMap, propMap, navigate]
  );

  return (
    <div>
      <PageHeader
        title="Property Reservations"
        subtitle="Time-bound inventory holds with automatic expiry detection on application launch"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Reservations' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Reserve Property
          </button>
        }
      />

      <DataTable data={reservations} columns={columns} searchPlaceholder="Search reservation ID..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Property Reservation"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleCreate} className="crm-btn crm-btn-primary">Confirm Reservation</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="crm-label">Customer</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="crm-input">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Available Property *</label>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="crm-input">
              {availableProps.map((p) => <option key={p.id} value={p.id}>{p.title} ({formatINR(p.askingPricePaise)})</option>)}
            </select>
          </div>
          <div className="grid gap-3 grid-cols-2">
            <div>
              <label className="crm-label">Reservation Token (₹)</label>
              <input type="number" value={amountRupees} onChange={(e) => setAmountRupees(Number(e.target.value))} className="crm-input tabular-nums" />
            </div>
            <div>
              <label className="crm-label">Validity (Days)</label>
              <input type="number" value={validDays} onChange={(e) => setValidDays(Number(e.target.value))} className="crm-input" />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
