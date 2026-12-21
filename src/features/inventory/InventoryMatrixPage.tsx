import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/utils/cn';
import { createId, nowISO, todayISO } from '@/utils/format';
import { formatINRCompact, rupeesToPaise } from '@/utils/money';

const STATUS_TILE: Record<string, string> = {
  Available: 'bg-[var(--success-soft)] border-[var(--success)]/40 text-[var(--success)] hover:bg-[var(--success)]/20',
  Reserved: 'bg-[var(--warning-soft)] border-[var(--warning)]/40 text-[var(--warning)] hover:bg-[var(--warning)]/20',
  Booked: 'bg-[var(--info-soft)] border-[var(--info)]/40 text-[var(--info)] hover:bg-[var(--info)]/20',
  Sold: 'bg-slate-200 dark:bg-slate-800 border-slate-400/40 text-slate-700 dark:text-slate-300',
  'On hold': 'bg-orange-100 dark:bg-orange-950/50 border-orange-400/40 text-orange-700 dark:text-orange-300',
  Inactive: 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-secondary)]',
};

export function InventoryMatrixPage({ fixedProjectId }: { fixedProjectId?: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);

  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const [selectedProjectId, setSelectedProjectId] = useState(fixedProjectId ?? id ?? '');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const activeProject = projects.find((p) => p.id === (fixedProjectId ?? id ?? selectedProjectId)) ?? projects[0];
  const units = useLiveQuery(
    () => (activeProject ? db.properties.where('projectId').equals(activeProject.id).toArray() : []),
    [activeProject?.id]
  ) ?? [];

  const filteredUnits = useMemo(
    () =>
      units.filter((u) => {
        if (u.status === 'Archived') return false;
        if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
        return true;
      }),
    [units, statusFilter]
  );

  const counts = useMemo(
    () => ({
      Available: units.filter((u) => u.status === 'Available').length,
      Reserved: units.filter((u) => u.status === 'Reserved').length,
      Booked: units.filter((u) => u.status === 'Booked').length,
      Sold: units.filter((u) => u.status === 'Sold').length,
    }),
    [units]
  );

  const handleBulkGenerateUnit = async () => {
    if (!activeProject) return;
    const refNo = await nextRefNumber('PROP');
    const unitNum = `U-${units.length + 101}`;
    const ts = nowISO();
    await db.properties.add({
      id: createId(),
      refNo,
      title: `${activeProject.name} — Unit ${unitNum}`,
      description: `Generated unit in ${activeProject.name}`,
      category: activeProject.projectType === 'Commercial Complex' ? 'Commercial' : activeProject.projectType === 'Plotted Layout' ? 'Land' : 'Residential',
      type: activeProject.projectType === 'Commercial Complex' ? 'Office space' : activeProject.projectType === 'Plotted Layout' ? 'Gated community plot' : 'Apartment',
      transactionType: 'sale',
      ownershipType: 'developer',
      projectId: activeProject.id,
      unitNumber: unitNum,
      branchId: activeProject.branchId,
      areaName: activeProject.address,
      city: activeProject.city,
      district: activeProject.district,
      state: 'Tamil Nadu',
      pincode: '636004',
      landAreaSqft: 1400,
      builtUpAreaSqft: activeProject.projectType === 'Plotted Layout' ? 0 : 1400,
      displayAreaUnit: 'sqft',
      bedrooms: activeProject.projectType === 'Apartment Development' ? 3 : 0,
      bathrooms: activeProject.projectType === 'Apartment Development' ? 2 : 0,
      balconies: 1,
      floors: 1,
      facing: 'East',
      furnishing: 'Unfurnished',
      parking: '1 Covered Car Park',
      constructionStatus: 'Under construction',
      amenities: activeProject.amenities.slice(0, 5),
      askingPricePaise: rupeesToPaise(5500000),
      minNegotiablePricePaise: rupeesToPaise(5200000),
      pricePerSqftPaise: rupeesToPaise(3928),
      brokeragePct: 2,
      negotiable: true,
      approvalStatus: 'Approved',
      ecStatus: 'Clear',
      verificationStatus: 'Pending',
      coverImage: activeProject.coverImage,
      gallery: activeProject.gallery,
      listingDate: todayISO(),
      status: 'Available',
      featured: false,
      tags: ['Generated'],
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    toast.success(`Added unit ${unitNum} (${refNo}) to ${activeProject.name}`);
  };

  if (!activeProject) {
    return (
      <EmptyState
        title="No projects available"
        action={<Link to="/projects" className="crm-btn crm-btn-primary">View Projects</Link>}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={`Unit Inventory — ${activeProject.name}`}
        subtitle={`${activeProject.projectType} • ${activeProject.city} • ${activeProject.reraRef ?? ''}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Projects', to: '/projects' },
          { label: 'Availability Matrix' },
        ]}
        actions={
          <>
            <button type="button" onClick={handleBulkGenerateUnit} className="crm-btn crm-btn-primary">
              <Plus className="h-3.5 w-3.5" /> Add Unit
            </button>
          </>
        }
      />

      <div className="crm-card p-3.5 mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {!fixedProjectId && !id && (
            <select
              value={activeProject.id}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="crm-input w-auto py-1.5 text-xs font-semibold"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.city})</option>
              ))}
            </select>
          )}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="crm-input w-auto py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Reserved">Reserved</option>
            <option value="Booked">Booked</option>
            <option value="Sold">Sold</option>
            <option value="On hold">On hold</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="text-[var(--success)]">● Available: {counts.Available}</span>
          <span className="text-[var(--warning)]">● Reserved: {counts.Reserved}</span>
          <span className="text-[var(--info)]">● Booked: {counts.Booked}</span>
          <span className="text-[var(--text-secondary)]">● Sold: {counts.Sold}</span>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {filteredUnits.map((unit) => (
          <button
            key={unit.id}
            type="button"
            onClick={() => navigate(`/properties/${unit.id}`)}
            className={cn(
              'rounded-xl border p-3 text-left transition-transform hover:-translate-y-0.5 cursor-pointer',
              STATUS_TILE[unit.status] ?? STATUS_TILE.Inactive
            )}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-heading text-sm font-extrabold">{unit.unitNumber ?? unit.refNo.slice(-4)}</span>
              <span className="text-[10px] font-bold uppercase opacity-80">{unit.facing.slice(0, 1)}</span>
            </div>
            <div className="mt-1 text-[11px] font-medium truncate">{unit.bedrooms ? `${unit.bedrooms} BHK` : unit.type}</div>
            <div className="mt-0.5 text-[11px] tabular-nums opacity-85">
              {(unit.builtUpAreaSqft || unit.landAreaSqft).toLocaleString('en-IN')} sq.ft
            </div>
            <div className="mt-2 pt-1.5 border-t border-current/15 flex items-center justify-between text-[11px] font-bold tabular-nums">
              <span>{formatINRCompact(unit.askingPricePaise)}</span>
              <span className="text-[9px] uppercase">{unit.status}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-5 crm-card p-4">
        <h3 className="text-sm font-bold mb-2">Project Status Summary</h3>
        <div className="flex flex-wrap gap-2 items-center text-xs">
          <StatusBadge status={activeProject.status} />
          <span className="text-[var(--text-secondary)]">
            Developer: <strong>{activeProject.developerName}</strong> • Blocks/Phases: <strong>{activeProject.numberOfBlocks}</strong> • Floors: <strong>{activeProject.numberOfFloors}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
