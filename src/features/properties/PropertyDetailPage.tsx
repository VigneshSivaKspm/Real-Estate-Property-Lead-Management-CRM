import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  CalendarPlus,
  Edit,
  FileDown,
  FileSpreadsheet,
  KeyRound,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db, logActivity } from '@/database/db';
import { generateDocumentPDF } from '@/services/export/exportService';
import { useAppStore } from '@/stores/appStore';
import { formatArea } from '@/utils/area';
import { formatDate, nowISO } from '@/utils/format';
import { formatINR } from '@/utils/money';

export function PropertyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [tab, setTab] = useState<'overview' | 'specs' | 'legal' | 'visits' | 'bookings'>('overview');

  const property = useLiveQuery(() => (id ? db.properties.get(id) : undefined), [id]);
  const project = useLiveQuery(() => (property?.projectId ? db.projects.get(property.projectId) : undefined), [property?.projectId]);
  const owner = useLiveQuery(() => (property?.ownerId ? db.owners.get(property.ownerId) : undefined), [property?.ownerId]);
  const agent = useLiveQuery(() => (property?.assignedEmployeeId ? db.employees.get(property.assignedEmployeeId) : undefined), [property?.assignedEmployeeId]);
  const visits = useLiveQuery(() => (id ? db.siteVisits.where('propertyId').equals(id).toArray() : []), [id]) ?? [];
  const bookings = useLiveQuery(() => (id ? db.bookings.where('propertyId').equals(id).toArray() : []), [id]) ?? [];
  const businessProfile = useLiveQuery(() => db.businessProfile.get('default'), []);

  if (!property) {
    return (
      <EmptyState
        title="Property not found"
        description="The requested property record could not be found."
        action={<Link to="/properties" className="crm-btn crm-btn-primary">Back to Properties</Link>}
      />
    );
  }

  const handleToggleArchive = async () => {
    const nextStatus = property.status === 'Archived' ? 'Available' : 'Archived';
    await db.properties.update(property.id, { status: nextStatus, updatedAt: nowISO() });
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: nextStatus === 'Archived' ? 'PROPERTY_ARCHIVED' : 'PROPERTY_RESTORED',
      entityType: 'property',
      entityId: property.id,
      entityRef: property.refNo,
      description: `Changed status of ${property.refNo} to ${nextStatus}`,
    });
    toast.success(`Property ${nextStatus === 'Archived' ? 'archived' : 'restored'}`);
  };

  const handleBrochurePDF = () => {
    generateDocumentPDF({
      docTitle: 'Property Brochure',
      docRef: property.refNo,
      date: property.listingDate,
      partyTitle: 'Property Highlight',
      partyLines: [
        property.title,
        `${property.areaName}, ${property.city}, ${property.state} - ${property.pincode}`,
        `${property.category} • ${property.type} • For ${property.transactionType.toUpperCase()}`,
      ],
      details: [
        { label: 'Asking Price', value: formatINR(property.askingPricePaise) },
        { label: 'Rate / Sq.Ft.', value: `${formatINR(property.pricePerSqftPaise)} / sq.ft` },
        { label: 'Land Area', value: formatArea(property.landAreaSqft, property.displayAreaUnit) },
        { label: 'Built-up Area', value: property.builtUpAreaSqft ? formatArea(property.builtUpAreaSqft, property.displayAreaUnit) : 'N/A' },
        { label: 'Configuration', value: property.bedrooms ? `${property.bedrooms} BHK • ${property.bathrooms} Baths` : property.type },
        { label: 'Facing', value: property.facing },
        { label: 'Furnishing', value: property.furnishing },
        { label: 'Construction Status', value: property.constructionStatus },
        { label: 'Approval / EC Status', value: `${property.approvalStatus} / ${property.ecStatus}` },
      ],
      totalLabel: 'ASKING PRICE',
      totalPaise: property.askingPricePaise,
      notes: property.description,
      filename: `${property.refNo}-brochure.pdf`,
      businessProfile,
    });
    toast.success('Property brochure PDF downloaded');
  };

  return (
    <div>
      <PageHeader
        title={property.title}
        subtitle={`${property.refNo} • ${property.category} • ${property.type}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Properties', to: '/properties' },
          { label: property.refNo },
        ]}
        actions={
          <>
            <button type="button" onClick={handleBrochurePDF} className="crm-btn crm-btn-secondary">
              <FileDown className="h-3.5 w-3.5" /> Brochure PDF
            </button>
            <button
              type="button"
              onClick={() => navigate(`/quotations/new?propertyId=${property.id}`)}
              className="crm-btn crm-btn-secondary"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Create Quote
            </button>
            {property.status === 'Available' && (
              <button
                type="button"
                onClick={() => navigate(`/bookings/new?propertyId=${property.id}`)}
                className="crm-btn crm-btn-accent"
              >
                <KeyRound className="h-3.5 w-3.5" /> Book Now
              </button>
            )}
            <Link to={`/properties/${property.id}/edit`} className="crm-btn crm-btn-primary">
              <Edit className="h-3.5 w-3.5" /> Edit
            </Link>
            <button type="button" onClick={handleToggleArchive} className="crm-btn crm-btn-secondary">
              {property.status === 'Archived' ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
              {property.status === 'Archived' ? 'Restore' : 'Archive'}
            </button>
          </>
        }
      />

      {/* Top Summary Banner */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <div className="crm-card overflow-hidden lg:col-span-2 flex flex-col sm:flex-row">
          <img
            src={property.coverImage}
            alt={property.title}
            className="h-52 sm:h-auto sm:w-72 object-cover bg-[var(--surface-muted)] shrink-0"
          />
          <div className="p-4 flex flex-col flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={property.status} />
              <span className="rounded bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-semibold uppercase">
                For {property.transactionType}
              </span>
              {property.featured && (
                <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[#8a6a32]">
                  Featured
                </span>
              )}
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <MapPin className="h-3.5 w-3.5" />
              {property.areaName}, {property.city}, {property.district} — {property.pincode}
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
              {property.description}
            </p>
            <div className="mt-auto pt-3 grid grid-cols-3 gap-2 border-t border-[var(--border)]">
              <div>
                <div className="text-[10px] uppercase text-[var(--text-secondary)]">Asking Price</div>
                <div className="text-sm font-bold text-[var(--primary)] tabular-nums">
                  {formatINR(property.askingPricePaise)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--text-secondary)]">Rate / Sq.Ft.</div>
                <div className="text-sm font-bold tabular-nums">{formatINR(property.pricePerSqftPaise)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--text-secondary)]">Area</div>
                <div className="text-sm font-bold tabular-nums">
                  {formatArea(property.builtUpAreaSqft || property.landAreaSqft, property.displayAreaUnit)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="crm-card p-4 space-y-2.5 text-xs">
          <h3 className="font-bold text-sm text-[var(--text-primary)]">Key Relationships</h3>
          <div className="flex justify-between py-1 border-b border-[var(--border)]">
            <span className="text-[var(--text-secondary)]">Project</span>
            <span className="font-semibold">
              {project ? <Link to={`/projects/${project.id}`} className="text-[var(--primary)] hover:underline">{project.name}</Link> : 'Independent'}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-[var(--border)]">
            <span className="text-[var(--text-secondary)]">Owner</span>
            <span className="font-semibold">{owner?.name ?? '—'}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-[var(--border)]">
            <span className="text-[var(--text-secondary)]">Assigned Exec</span>
            <span className="font-semibold">{agent?.name ?? '—'}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-[var(--border)]">
            <span className="text-[var(--text-secondary)]">Site Visits</span>
            <span className="font-semibold tabular-nums">{visits.length}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-[var(--border)]">
            <span className="text-[var(--text-secondary)]">Bookings</span>
            <span className="font-semibold tabular-nums">{bookings.length}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-[var(--text-secondary)]">Listed Date</span>
            <span className="font-semibold">{formatDate(property.listingDate)}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/site-visits?new=1&propertyId=${property.id}`)}
            className="crm-btn crm-btn-secondary w-full mt-2"
          >
            <CalendarPlus className="h-3.5 w-3.5" /> Schedule Site Visit
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-3 flex flex-wrap gap-1 border-b border-[var(--border)]">
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'specs', label: 'Specifications & Amenities' },
          { key: 'legal', label: 'Legal & Approvals' },
          { key: 'visits', label: `Site Visits (${visits.length})` },
          { key: 'bookings', label: `Bookings (${bookings.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
              tab === t.key
                ? 'border-[var(--primary)] text-[var(--primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="crm-card p-4">
        {tab === 'overview' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            {[
              { label: 'Land Area', value: `${property.landAreaSqft.toLocaleString('en-IN')} sq.ft` },
              { label: 'Built-up Area', value: property.builtUpAreaSqft ? `${property.builtUpAreaSqft.toLocaleString('en-IN')} sq.ft` : '—' },
              { label: 'Bedrooms / Baths', value: property.bedrooms ? `${property.bedrooms} BHK / ${property.bathrooms} Bath` : '—' },
              { label: 'Facing Direction', value: property.facing },
              { label: 'Furnishing', value: property.furnishing },
              { label: 'Construction Status', value: property.constructionStatus },
              { label: 'Min Negotiable Price', value: formatINR(property.minNegotiablePricePaise) },
              { label: 'Brokerage', value: `${property.brokeragePct}%` },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-[var(--surface-muted)]/60 p-3">
                <div className="text-[10px] font-semibold uppercase text-[var(--text-secondary)]">{item.label}</div>
                <div className="mt-1 font-bold text-[var(--text-primary)] tabular-nums">{item.value}</div>
              </div>
            ))}
          </div>
        )}
        {tab === 'specs' && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-3">
              <div><strong>Road Width:</strong> {property.roadWidth ?? '—'}</div>
              <div><strong>Water:</strong> {property.waterAvailability ?? '—'}</div>
              <div><strong>Electricity:</strong> {property.electricityAvailability ?? '—'}</div>
              <div><strong>Parking:</strong> {property.parking}</div>
              <div><strong>Plot Dimensions:</strong> {property.plotDimensions ?? '—'}</div>
              <div><strong>Unit Number:</strong> {property.unitNumber ?? '—'}</div>
            </div>
            <div>
              <div className="mb-1.5 font-bold">Amenities</div>
              <div className="flex flex-wrap gap-1.5">
                {property.amenities.map((a) => (
                  <span key={a} className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[11px] font-medium">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
        {tab === 'legal' && (
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div><strong>Survey Number:</strong> {property.surveyNumber ?? '—'}</div>
            <div><strong>Patta Number:</strong> {property.pattaNumber ?? '—'}</div>
            <div><strong>RERA Ref (Demo):</strong> {property.reraNumber ?? '—'}</div>
            <div><strong>Approval Status:</strong> <StatusBadge status={property.approvalStatus} /></div>
            <div><strong>EC Status:</strong> <StatusBadge status={property.ecStatus} /></div>
            <div><strong>Verification:</strong> <StatusBadge status={property.verificationStatus} /></div>
          </div>
        )}
        {tab === 'visits' && (
          visits.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No site visits recorded for this property yet.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {visits.map((v) => (
                <div key={v.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <div className="font-semibold">{v.visitorName} ({v.refNo})</div>
                    <div className="text-[var(--text-secondary)]">{formatDate(v.visitDate)} • {v.startTime}</div>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
              ))}
            </div>
          )
        )}
        {tab === 'bookings' && (
          bookings.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No bookings recorded for this property yet.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {bookings.map((b) => (
                <Link key={b.id} to={`/bookings/${b.id}`} className="flex items-center justify-between py-2.5 text-xs hover:bg-[var(--surface-muted)] px-2 rounded">
                  <div>
                    <div className="font-semibold">{b.refNo}</div>
                    <div className="text-[var(--text-secondary)]">{formatDate(b.bookingDate)} • {formatINR(b.finalValuePaise)}</div>
                  </div>
                  <StatusBadge status={b.status} />
                </Link>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
