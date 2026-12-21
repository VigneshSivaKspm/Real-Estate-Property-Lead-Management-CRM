import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { matchPropertiesForLead } from '@/services/business/calculations';
import { formatArea } from '@/utils/area';
import { formatINR } from '@/utils/money';

export function PropertyMatchingPage() {
  const navigate = useNavigate();
  const leads = useLiveQuery(() => db.leads.filter((l) => l.stage !== 'Lost').toArray(), []) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [includeUnavailable, setIncludeUnavailable] = useState(false);

  const activeLead = leads.find((l) => l.id === selectedLeadId) ?? leads[0];

  const matches = useMemo(() => {
    if (!activeLead) return [];
    return matchPropertiesForLead(activeLead, properties, includeUnavailable).slice(0, 24);
  }, [activeLead, properties, includeUnavailable]);

  return (
    <div>
      <PageHeader
        title="Rule-Based Property Matching"
        subtitle="Transparent scoring engine comparing customer requirements against live property inventory (no external AI)"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Properties', to: '/properties' },
          { label: 'Property Matching' },
        ]}
      />

      <div className="crm-card p-4 mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1 max-w-md">
          <label className="crm-label">Select Lead / Buyer Requirement</label>
          <select
            value={activeLead?.id ?? ''}
            onChange={(e) => setSelectedLeadId(e.target.value)}
            className="crm-input"
          >
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.fullName} ({l.refNo}) — {l.preferredCategory} in {l.city}
              </option>
            ))}
          </select>
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={includeUnavailable}
            onChange={(e) => setIncludeUnavailable(e.target.checked)}
            className="rounded accent-[var(--primary)]"
          />
          Include reserved/sold listings
        </label>
      </div>

      {activeLead && (
        <div className="crm-card p-3.5 mb-4 flex flex-wrap items-center gap-4 text-xs bg-[var(--accent-soft)]/35">
          <div><strong>Requirement:</strong> {activeLead.requirementType} • {activeLead.preferredCategory} ({activeLead.preferredType ?? 'Any'})</div>
          <div><strong>Location:</strong> {activeLead.preferredLocations.join(', ')}</div>
          <div><strong>Budget:</strong> {formatINR(activeLead.minBudgetPaise)} – {formatINR(activeLead.maxBudgetPaise)}</div>
          {activeLead.bedrooms && <div><strong>Bedrooms:</strong> {activeLead.bedrooms}+ BHK</div>}
          {activeLead.facingPreference && <div><strong>Facing:</strong> {activeLead.facingPreference}</div>}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {matches.map(({ property, score, matchedCriteria, unmatchedCriteria }) => (
          <div key={property.id} className="crm-card crm-card-hover overflow-hidden flex flex-col">
            <div className="relative h-36 bg-[var(--surface-muted)]">
              <img src={property.coverImage} alt={property.title} className="h-full w-full object-cover" />
              <div className="absolute left-2 top-2">
                <StatusBadge status={property.status} />
              </div>
              <div className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[var(--primary)] px-2.5 py-0.5 text-xs font-bold text-white shadow">
                <Sparkles className="h-3 w-3 text-[var(--accent)]" /> {score}% Match
              </div>
            </div>
            <div className="p-3.5 flex-1 flex flex-col">
              <div className="text-[10px] font-semibold text-[var(--text-secondary)]">
                {property.refNo} • {property.city}
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] line-clamp-1 mt-0.5">
                {property.title}
              </h3>
              <div className="mt-1 flex items-center justify-between text-xs tabular-nums">
                <span className="font-bold text-[var(--primary)]">{formatINR(property.askingPricePaise)}</span>
                <span className="text-[var(--text-secondary)]">
                  {formatArea(property.builtUpAreaSqft || property.landAreaSqft, property.displayAreaUnit)}
                </span>
              </div>
              <div className="mt-2.5 space-y-1 text-[11px]">
                {matchedCriteria.slice(0, 3).map((m) => (
                  <div key={m} className="flex items-center gap-1.5 text-[var(--success)]">
                    <CheckCircle2 className="h-3 w-3 shrink-0" /> {m}
                  </div>
                ))}
                {unmatchedCriteria.slice(0, 2).map((u) => (
                  <div key={u} className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <XCircle className="h-3 w-3 shrink-0" /> {u}
                  </div>
                ))}
              </div>
              <div className="mt-auto pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/properties/${property.id}`)}
                  className="crm-btn crm-btn-secondary flex-1 py-1.5 text-xs"
                >
                  Details
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/quotations/new?propertyId=${property.id}&leadId=${activeLead?.id ?? ''}`)}
                  className="crm-btn crm-btn-primary flex-1 py-1.5 text-xs"
                >
                  Create Quote
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
