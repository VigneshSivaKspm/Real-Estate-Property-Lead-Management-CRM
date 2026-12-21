import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Archive,
  Eye,
  GitCompare,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PROPERTY_CATEGORIES, PROPERTY_STATUSES, TAMIL_NADU_CITIES } from '@/config/constants';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { Property } from '@/types/models';
import { formatArea } from '@/utils/area';
import { formatDate, nowISO } from '@/utils/format';
import { formatINR } from '@/utils/money';

export function PropertiesPage({ archivedOnly = false }: { archivedOnly?: boolean }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') ?? 'ALL');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? 'ALL');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const allProperties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const owners = useLiveQuery(() => db.owners.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);
  const ownerMap = useMemo(() => new Map(owners.map((o) => [o.id, o.name])), [owners]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);

  const filtered = useMemo(() => {
    return allProperties.filter((p) => {
      if (activeBranchId !== 'ALL' && p.branchId !== activeBranchId) return false;
      if (archivedOnly) return p.status === 'Archived';
      if (p.status === 'Archived') return false;
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (cityFilter !== 'ALL' && p.city !== cityFilter) return false;
      return true;
    });
  }, [allProperties, activeBranchId, archivedOnly, categoryFilter, statusFilter, cityFilter]);

  const handleBulkStatus = async (rows: Property[], newStatus: Property['status'], clear: () => void) => {
    await Promise.all(rows.map((r) => db.properties.update(r.id, { status: newStatus, updatedAt: nowISO() })));
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'PROPERTY_BULK_STATUS',
      entityType: 'property',
      entityId: rows[0]?.id ?? '',
      entityRef: `${rows.length} properties`,
      description: `Updated ${rows.length} properties to ${newStatus}`,
    });
    toast.success(`Updated ${rows.length} properties to ${newStatus}`);
    clear();
  };

  const columns = useMemo<ColumnDef<Property, unknown>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Property',
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex items-center gap-2.5 min-w-[230px]">
              <img
                src={p.coverImage}
                alt={p.title}
                loading="lazy"
                className="h-10 w-14 rounded-md object-cover bg-[var(--surface-muted)] shrink-0"
              />
              <div className="min-w-0">
                <div className="font-semibold text-[var(--text-primary)] truncate max-w-[220px]">
                  {p.title}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {p.refNo} • {p.type}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.category}</div>
            <div className="text-[10px] uppercase text-[var(--text-secondary)]">{row.original.transactionType}</div>
          </div>
        ),
      },
      {
        accessorKey: 'city',
        header: 'Location',
        cell: ({ row }) => (
          <div>
            <div>{row.original.city}</div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate max-w-[140px]">{row.original.areaName}</div>
          </div>
        ),
      },
      {
        id: 'project',
        header: 'Project / Owner',
        accessorFn: (r) => (r.projectId ? projectMap.get(r.projectId) ?? '' : ownerMap.get(r.ownerId ?? '') ?? ''),
        cell: ({ row }) => (
          <div className="max-w-[160px] truncate">
            {row.original.projectId
              ? projectMap.get(row.original.projectId) ?? '—'
              : ownerMap.get(row.original.ownerId ?? '') ?? 'Independent'}
          </div>
        ),
      },
      {
        id: 'area',
        header: 'Area',
        accessorFn: (r) => r.builtUpAreaSqft || r.landAreaSqft,
        cell: ({ row }) => (
          <span className="tabular-nums whitespace-nowrap">
            {formatArea(row.original.builtUpAreaSqft || row.original.landAreaSqft, row.original.displayAreaUnit)}
          </span>
        ),
      },
      {
        accessorKey: 'askingPricePaise',
        header: 'Price',
        cell: ({ row }) => (
          <div className="tabular-nums whitespace-nowrap">
            <div className="font-semibold">
              {row.original.transactionType === 'rent' && row.original.monthlyRentPaise
                ? `${formatINR(row.original.monthlyRentPaise)}/mo`
                : formatINR(row.original.askingPricePaise)}
            </div>
            <div className="text-[10px] text-[var(--text-secondary)]">
              {formatINR(row.original.pricePerSqftPaise)} / sq.ft
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'agent',
        header: 'Assigned',
        accessorFn: (r) => empMap.get(r.assignedEmployeeId ?? '') ?? '—',
        cell: ({ row }) => (
          <span className="text-xs whitespace-nowrap">
            {empMap.get(row.original.assignedEmployeeId ?? '') ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'listingDate',
        header: 'Listed',
        cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.listingDate)}</span>,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => navigate(`/properties/${row.original.id}`)}
              className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--primary)]"
              title="View details"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCompareIds((prev) =>
                  prev.includes(row.original.id)
                    ? prev.filter((id) => id !== row.original.id)
                    : prev.length < 3
                    ? [...prev, row.original.id]
                    : prev
                )
              }
              className={`rounded p-1 hover:bg-[var(--surface-muted)] ${
                compareIds.includes(row.original.id)
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-secondary)]'
              }`}
              title="Select for comparison (up to 3)"
            >
              <GitCompare className="h-3.5 w-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [projectMap, ownerMap, empMap, navigate, compareIds]
  );

  const compareProperties = allProperties.filter((p) => compareIds.includes(p.id));

  return (
    <div>
      <PageHeader
        title={archivedOnly ? 'Archived Properties' : 'Property Inventory'}
        subtitle={`${filtered.length} ${archivedOnly ? 'archived' : 'active'} listings across residential, commercial, land & industrial portfolios`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Properties', to: '/properties' },
          ...(archivedOnly ? [{ label: 'Archived' }] : []),
        ]}
        actions={
          <>
            {compareIds.length >= 2 && (
              <button type="button" onClick={() => setCompareOpen(true)} className="crm-btn crm-btn-accent">
                <GitCompare className="h-3.5 w-3.5" /> Compare ({compareIds.length})
              </button>
            )}
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`rounded-md p-1.5 ${viewMode === 'table' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--text-secondary)]'}`}
                aria-label="Table view"
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-md p-1.5 ${viewMode === 'grid' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--text-secondary)]'}`}
                aria-label="Grid view"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
            </div>
            {!archivedOnly && (
              <Link to="/properties/new" className="crm-btn crm-btn-primary">
                <Plus className="h-3.5 w-3.5" /> Add Property
              </Link>
            )}
          </>
        }
      />

      {/* Filter Bar for Grid Mode (or shared) */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="crm-input w-auto py-1.5 text-xs"
        >
          <option value="ALL">All Categories</option>
          {PROPERTY_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {!archivedOnly && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="crm-input w-auto py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            {PROPERTY_STATUSES.filter((s) => s !== 'Archived').map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        )}
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="crm-input w-auto py-1.5 text-xs"
        >
          <option value="ALL">All Cities</option>
          {TAMIL_NADU_CITIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {(categoryFilter !== 'ALL' || statusFilter !== 'ALL' || cityFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('ALL');
              setStatusFilter('ALL');
              setCityFilter('ALL');
            }}
            className="crm-btn crm-btn-ghost py-1.5 text-xs"
          >
            Reset Filters
          </button>
        )}
      </div>

      {viewMode === 'table' ? (
        <DataTable
          data={filtered}
          columns={columns}
          searchPlaceholder="Search property title, ref no, city..."
          exportFilename="leo-properties"
          exportColumns={[
            { header: 'Ref No', key: 'refNo', width: 16 },
            { header: 'Title', key: 'title', width: 32 },
            { header: 'Category', key: 'category', width: 14 },
            { header: 'Type', key: 'type', width: 20 },
            { header: 'Transaction', key: 'transactionType', width: 12 },
            { header: 'City', key: 'city', width: 15 },
            { header: 'Area (SqFt)', key: 'areaSqft', width: 14 },
            { header: 'Price (INR)', key: 'price', width: 18 },
            { header: 'Status', key: 'status', width: 16 },
          ]}
          mapExportRow={(p) => ({
            refNo: p.refNo,
            title: p.title,
            category: p.category,
            type: p.type,
            transactionType: p.transactionType,
            city: p.city,
            areaSqft: p.builtUpAreaSqft || p.landAreaSqft,
            price: p.askingPricePaise / 100,
            status: p.status,
          })}
          onRowClick={(row) => navigate(`/properties/${row.id}`)}
          bulkActions={(rows, clear) => (
            <>
              {archivedOnly ? (
                <button
                  type="button"
                  onClick={() => handleBulkStatus(rows, 'Available', clear)}
                  className="inline-flex items-center gap-1 rounded bg-[var(--success)] px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  <RotateCcw className="h-3 w-3" /> Restore
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleBulkStatus(rows, 'Archived', clear)}
                  className="inline-flex items-center gap-1 rounded bg-[var(--primary)] px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  <Archive className="h-3 w-3" /> Archive
                </button>
              )}
            </>
          )}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.slice(0, 48).map((p) => (
            <div
              key={p.id}
              onClick={() => navigate(`/properties/${p.id}`)}
              className="crm-card crm-card-hover overflow-hidden cursor-pointer flex flex-col"
            >
              <div className="relative h-40 w-full bg-[var(--surface-muted)]">
                <img src={p.coverImage} alt={p.title} loading="lazy" className="h-full w-full object-cover" />
                <div className="absolute left-2 top-2">
                  <StatusBadge status={p.status} />
                </div>
                <span className="absolute right-2 top-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                  {p.transactionType}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-3">
                <div className="text-[10px] font-semibold text-[var(--text-secondary)]">
                  {p.refNo} • {p.category}
                </div>
                <h3 className="mt-0.5 text-sm font-bold text-[var(--text-primary)] line-clamp-1">
                  {p.title}
                </h3>
                <div className="mt-1 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{p.areaName}, {p.city}</span>
                </div>
                <div className="mt-auto pt-3 flex items-baseline justify-between border-t border-[var(--border)]">
                  <div className="font-bold text-sm text-[var(--primary)] tabular-nums">
                    {formatINR(p.askingPricePaise)}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                    {formatArea(p.builtUpAreaSqft || p.landAreaSqft, p.displayAreaUnit)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Property Comparison Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Property Comparison"
        subtitle="Side-by-side comparison of selected properties"
        size="xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="p-2 text-left text-[var(--text-secondary)]">Attribute</th>
                {compareProperties.map((p) => (
                  <th key={p.id} className="p-2 text-left font-bold text-[var(--text-primary)] min-w-[180px]">
                    {p.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                { label: 'Reference', fn: (p: Property) => p.refNo },
                { label: 'Category / Type', fn: (p: Property) => `${p.category} • ${p.type}` },
                { label: 'Location', fn: (p: Property) => `${p.areaName}, ${p.city}` },
                { label: 'Asking Price', fn: (p: Property) => formatINR(p.askingPricePaise) },
                { label: 'Rate / Sq.Ft.', fn: (p: Property) => formatINR(p.pricePerSqftPaise) },
                { label: 'Area', fn: (p: Property) => formatArea(p.builtUpAreaSqft || p.landAreaSqft, p.displayAreaUnit) },
                { label: 'Bedrooms / Baths', fn: (p: Property) => `${p.bedrooms} / ${p.bathrooms}` },
                { label: 'Facing', fn: (p: Property) => p.facing },
                { label: 'Furnishing', fn: (p: Property) => p.furnishing },
                { label: 'Status', fn: (p: Property) => p.status },
              ].map((row) => (
                <tr key={row.label}>
                  <td className="p-2 font-semibold text-[var(--text-secondary)]">{row.label}</td>
                  {compareProperties.map((p) => (
                    <td key={p.id} className="p-2 tabular-nums">{row.fn(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
