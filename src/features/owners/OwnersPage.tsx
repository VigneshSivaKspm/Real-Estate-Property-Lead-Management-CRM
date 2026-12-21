import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TAMIL_NADU_CITIES } from '@/config/constants';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { PropertyOwner } from '@/types/models';
import { createId, nowISO } from '@/utils/format';

export function OwnersPage() {
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [ownerType, setOwnerType] = useState<'Individual' | 'Company'>('Individual');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Salem');
  const [brokeragePct, setBrokeragePct] = useState(2);

  const owners = useLiveQuery(() => db.owners.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];

  const enriched = useMemo(
    () =>
      owners.map((o) => {
        const linked = properties.filter((p) => p.ownerId === o.id);
        return {
          ...o,
          propertyCount: linked.length,
          activeListings: linked.filter((p) => p.status === 'Available').length,
        };
      }),
    [owners, properties]
  );

  const handleAdd = async () => {
    if (!name.trim() || !phone.trim()) {
      toast.error('Owner name and phone are required');
      return;
    }
    const refNo = await nextRefNumber('OWN');
    const id = createId();
    const ts = nowISO();
    await db.owners.add({
      id,
      refNo,
      name: name.trim(),
      ownerType,
      phone: phone.trim(),
      email: email.trim() || undefined,
      address: `${city}, Tamil Nadu`,
      city,
      district: city,
      preferredComm: 'Phone',
      brokeragePct,
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'OWNER_CREATED',
      entityType: 'owner',
      entityId: id,
      entityRef: refNo,
      description: `Added property owner ${name}`,
    });
    toast.success(`Owner ${refNo} added`);
    setName('');
    setPhone('');
    setEmail('');
    setModalOpen(false);
  };

  type Row = PropertyOwner & { propertyCount: number; activeListings: number };
  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Owner ID' },
      { accessorKey: 'name', header: 'Owner Name', cell: ({ row }) => <span className="font-semibold">{row.original.name}</span> },
      { accessorKey: 'ownerType', header: 'Type' },
      { accessorKey: 'phone', header: 'Mobile' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'propertyCount', header: 'Properties' },
      { accessorKey: 'activeListings', header: 'Active' },
      { accessorKey: 'brokeragePct', header: 'Brokerage %', cell: ({ row }) => `${row.original.brokeragePct}%` },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    []
  );

  return (
    <div>
      <PageHeader
        title="Property Owners & Developers"
        subtitle="Manage individual owners, developer entities, brokerage agreements & linked properties"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Property Owners' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Add Owner
          </button>
        }
      />

      <DataTable
        data={enriched}
        columns={columns}
        searchPlaceholder="Search owner name, phone, city..."
        exportFilename="leo-property-owners"
        exportColumns={[
          { header: 'Owner ID', key: 'refNo', width: 15 },
          { header: 'Name', key: 'name', width: 25 },
          { header: 'Type', key: 'ownerType', width: 14 },
          { header: 'Phone', key: 'phone', width: 15 },
          { header: 'City', key: 'city', width: 14 },
          { header: 'Properties', key: 'propertyCount', width: 12 },
          { header: 'Brokerage %', key: 'brokeragePct', width: 12 },
        ]}
        mapExportRow={(r) => ({
          refNo: r.refNo,
          name: r.name,
          ownerType: r.ownerType,
          phone: r.phone,
          city: r.city,
          propertyCount: r.propertyCount,
          brokeragePct: r.brokeragePct,
        })}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Property Owner"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleAdd} className="crm-btn crm-btn-primary">Save Owner</button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="crm-label">Full Name / Company *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Owner Type</label>
            <select value={ownerType} onChange={(e) => setOwnerType(e.target.value as 'Individual' | 'Company')} className="crm-input">
              <option value="Individual">Individual</option>
              <option value="Company">Company</option>
            </select>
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
            <label className="crm-label">Agreed Brokerage (%)</label>
            <input type="number" step="0.1" value={brokeragePct} onChange={(e) => setBrokeragePct(Number(e.target.value))} className="crm-input" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
