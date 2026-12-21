import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PROPERTY_IMAGE_FALLBACKS, TAMIL_NADU_CITIES } from '@/config/constants';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { PropertyProject } from '@/types/models';
import { createId, nowISO, todayISO } from '@/utils/format';
import { formatINRCompact } from '@/utils/money';

export function ProjectsPage() {
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [developerName, setDeveloperName] = useState('LEO Developers');
  const [projectType, setProjectType] = useState<PropertyProject['projectType']>('Apartment Development');
  const [city, setCity] = useState('Salem');
  const [blocks, setBlocks] = useState(2);
  const [floors, setFloors] = useState(5);
  const [status, setStatus] = useState<PropertyProject['status']>('Launched');

  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);

  const enriched = useMemo(() => {
    return projects
      .filter((p) => activeBranchId === 'ALL' || p.branchId === activeBranchId)
      .map((p) => {
        const units = properties.filter((u) => u.projectId === p.id && u.status !== 'Archived');
        const salesVal = bookings
          .filter((b) => b.projectId === p.id && b.status !== 'Cancelled')
          .reduce((s, b) => s + b.finalValuePaise, 0);
        return {
          ...p,
          totalUnits: units.length,
          availableUnits: units.filter((u) => u.status === 'Available').length,
          reservedUnits: units.filter((u) => u.status === 'Reserved').length,
          bookedUnits: units.filter((u) => u.status === 'Booked').length,
          soldUnits: units.filter((u) => u.status === 'Sold').length,
          salesValuePaise: salesVal,
        };
      });
  }, [projects, properties, bookings, activeBranchId]);

  const handleCreate = async () => {
    if (!name.trim()) {
      toast.error('Project name is required');
      return;
    }
    const refNo = await nextRefNumber('PRJ');
    const id = createId();
    const ts = nowISO();
    await db.projects.add({
      id,
      refNo,
      name: name.trim(),
      developerName,
      description: `${name.trim()} — ${projectType} in ${city}`,
      projectType,
      address: `${city}, Tamil Nadu`,
      city,
      district: city,
      totalLandAreaSqft: 87120,
      areaUnit: 'acre',
      numberOfBlocks: blocks,
      numberOfFloors: floors,
      launchDate: todayISO(),
      expectedCompletionDate: todayISO(),
      possessionDate: todayISO(),
      amenities: ['24/7 Security', 'Power Backup', 'Landscaped Park'],
      managerId: activeUserId,
      branchId: activeBranchId !== 'ALL' ? activeBranchId : 'br-salem',
      status,
      coverImage: PROPERTY_IMAGE_FALLBACKS[projects.length % PROPERTY_IMAGE_FALLBACKS.length],
      gallery: PROPERTY_IMAGE_FALLBACKS.slice(0, 3),
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'PROJECT_CREATED',
      entityType: 'project',
      entityId: id,
      entityRef: refNo,
      description: `Created real estate project ${refNo} (${name})`,
    });
    toast.success(`Project ${refNo} created`);
    setName('');
    setModalOpen(false);
  };

  type EnrichedProject = (typeof enriched)[number];

  const columns = useMemo<ColumnDef<EnrichedProject, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Project',
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex items-center gap-2.5 min-w-[210px]">
              <img src={p.coverImage} alt={p.name} className="h-10 w-14 rounded-md object-cover shrink-0" />
              <div>
                <div className="font-semibold text-[var(--text-primary)]">{p.name}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">{p.refNo} • {p.developerName}</div>
              </div>
            </div>
          );
        },
      },
      { accessorKey: 'projectType', header: 'Type' },
      { accessorKey: 'city', header: 'Location' },
      { accessorKey: 'totalUnits', header: 'Total' },
      {
        accessorKey: 'availableUnits',
        header: 'Available',
        cell: ({ row }) => <span className="font-semibold text-[var(--success)] tabular-nums">{row.original.availableUnits}</span>,
      },
      {
        accessorKey: 'reservedUnits',
        header: 'Reserved',
        cell: ({ row }) => <span className="font-semibold text-[var(--warning)] tabular-nums">{row.original.reservedUnits}</span>,
      },
      {
        accessorKey: 'bookedUnits',
        header: 'Booked',
        cell: ({ row }) => <span className="font-semibold text-[var(--info)] tabular-nums">{row.original.bookedUnits}</span>,
      },
      { accessorKey: 'soldUnits', header: 'Sold' },
      {
        accessorKey: 'salesValuePaise',
        header: 'Sales Value',
        cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINRCompact(row.original.salesValuePaise)}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'manager',
        header: 'Manager',
        accessorFn: (r) => empMap.get(r.managerId) ?? '—',
      },
    ],
    [empMap]
  );

  return (
    <div>
      <PageHeader
        title="Real Estate Projects"
        subtitle="Manage apartment developments, gated communities, villa projects, plotted layouts & commercial complexes"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Projects' }]}
        actions={
          <>
            <Link to="/inventory" className="crm-btn crm-btn-secondary">Availability Matrix</Link>
            <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
              <Plus className="h-3.5 w-3.5" /> New Project
            </button>
          </>
        }
      />

      <DataTable
        data={enriched}
        columns={columns}
        searchPlaceholder="Search projects..."
        onRowClick={(r) => navigate(`/projects/${r.id}`)}
        exportFilename="leo-projects"
        exportColumns={[
          { header: 'Ref No', key: 'refNo', width: 15 },
          { header: 'Project Name', key: 'name', width: 28 },
          { header: 'Type', key: 'projectType', width: 22 },
          { header: 'City', key: 'city', width: 14 },
          { header: 'Total Units', key: 'totalUnits', width: 12 },
          { header: 'Available', key: 'availableUnits', width: 12 },
          { header: 'Status', key: 'status', width: 18 },
        ]}
        mapExportRow={(r) => ({
          refNo: r.refNo,
          name: r.name,
          projectType: r.projectType,
          city: r.city,
          totalUnits: r.totalUnits,
          availableUnits: r.availableUnits,
          status: r.status,
        })}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Real Estate Project"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleCreate} className="crm-btn crm-btn-primary">Create Project</button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="crm-label">Project Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="crm-input" placeholder="e.g. Emerald Heights Phase II" />
          </div>
          <div>
            <label className="crm-label">Developer Name</label>
            <input value={developerName} onChange={(e) => setDeveloperName(e.target.value)} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Project Type</label>
            <select value={projectType} onChange={(e) => setProjectType(e.target.value as PropertyProject['projectType'])} className="crm-input">
              {['Apartment Development', 'Gated Community', 'Plotted Layout', 'Villa Project', 'Commercial Complex', 'Mixed Use'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="crm-label">City</label>
            <select value={city} onChange={(e) => setCity(e.target.value)} className="crm-input">
              {TAMIL_NADU_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as PropertyProject['status'])} className="crm-input">
              {['Planning', 'Pre-launch', 'Launched', 'Under development', 'Ready for possession', 'Completed', 'On hold'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="crm-label">Blocks / Phases</label>
            <input type="number" value={blocks} onChange={(e) => setBlocks(Number(e.target.value))} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Floors</label>
            <input type="number" value={floors} onChange={(e) => setFloors(Number(e.target.value))} className="crm-input" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
