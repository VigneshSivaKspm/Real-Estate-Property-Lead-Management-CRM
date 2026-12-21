import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarPlus, Edit, MessageSquarePlus, Sparkles, UserCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LOST_REASONS } from '@/config/constants';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { calculateLeadScore, matchPropertiesForLead } from '@/services/business/calculations';
import { useAppStore } from '@/stores/appStore';
import { createId, formatDate, formatRelative, nowISO } from '@/utils/format';
import { formatINR } from '@/utils/money';

export function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);

  const [noteText, setNoteText] = useState('');
  const [lostModal, setLostModal] = useState(false);
  const [lostReason, setLostReason] = useState<string>(LOST_REASONS[0]);

  const lead = useLiveQuery(() => (id ? db.leads.get(id) : undefined), [id]);
  const interactions = useLiveQuery(() => (id ? db.leadInteractions.where('leadId').equals(id).reverse().toArray() : []), [id]) ?? [];
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const employee = useLiveQuery(() => (lead ? db.employees.get(lead.assignedEmployeeId) : undefined), [lead?.assignedEmployeeId]);

  const scoreBreakdown = useMemo(
    () => (lead ? calculateLeadScore(lead, { interactionCount: interactions.length }) : null),
    [lead, interactions.length]
  );

  const matches = useMemo(
    () => (lead ? matchPropertiesForLead(lead, properties).slice(0, 4) : []),
    [lead, properties]
  );

  if (!lead) {
    return (
      <EmptyState
        title="Lead not found"
        action={<Link to="/leads" className="crm-btn crm-btn-primary">Back to Leads</Link>}
      />
    );
  }

  const handleAddInteraction = async () => {
    if (!noteText.trim()) return;
    const ts = nowISO();
    await db.leadInteractions.add({
      id: createId(),
      leadId: lead.id,
      type: 'Note',
      summary: noteText.trim(),
      employeeId: activeUserId,
      interactionDate: ts,
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    const newScore = calculateLeadScore(lead, { interactionCount: interactions.length + 1 });
    await db.leads.update(lead.id, {
      lastContactedAt: ts,
      leadScore: newScore.total,
      priority: newScore.priority,
      updatedAt: ts,
    });
    setNoteText('');
    toast.success('Interaction recorded & lead score recalculated');
  };

  const handleConvertToCustomer = async () => {
    if (lead.convertedCustomerId) {
      navigate(`/customers/${lead.convertedCustomerId}`);
      return;
    }
    const refNo = await nextRefNumber('CUST');
    const custId = createId();
    const ts = nowISO();
    await db.transaction('rw', db.customers, db.leads, db.activityLogs, async () => {
      await db.customers.add({
        id: custId,
        refNo,
        fullName: lead.fullName,
        phone: lead.phone,
        normalizedPhone: lead.normalizedPhone,
        email: lead.email,
        address: lead.city,
        city: lead.city,
        district: lead.city,
        customerType: 'Buyer',
        preferredComm: lead.preferredComm,
        preferredCategory: lead.preferredCategory,
        budgetMinPaise: lead.minBudgetPaise,
        budgetMaxPaise: lead.maxBudgetPaise,
        requirementSummary: `${lead.requirementType} ${lead.preferredCategory} in ${lead.preferredLocations.join(', ')}`,
        assignedEmployeeId: lead.assignedEmployeeId,
        branchId: lead.branchId,
        sourceLeadId: lead.id,
        shortlistedPropertyIds: lead.shortlistedPropertyIds,
        tags: ['Converted Lead'],
        status: 'Active',
        createdAt: ts,
        updatedAt: ts,
        createdBy: activeUserId,
        updatedBy: activeUserId,
      });
      await db.leads.update(lead.id, {
        stage: 'Converted',
        convertedCustomerId: custId,
        updatedAt: ts,
      });
      await logActivity({
        userId: activeUserId,
        userName: activeUserName,
        action: 'LEAD_CONVERTED',
        entityType: 'lead',
        entityId: lead.id,
        entityRef: lead.refNo,
        description: `Converted lead ${lead.refNo} into customer ${refNo}`,
      });
    });
    toast.success(`Converted to Customer ${refNo}`);
    navigate(`/customers/${custId}`);
  };

  const handleMarkLost = async () => {
    await db.leads.update(lead.id, {
      stage: 'Lost',
      lostReason,
      updatedAt: nowISO(),
    });
    setLostModal(false);
    toast.success('Lead marked as Lost');
  };

  return (
    <div>
      <PageHeader
        title={lead.fullName}
        subtitle={`${lead.refNo} • ${lead.phone} • ${lead.source}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Leads', to: '/leads' },
          { label: lead.refNo },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate(`/site-visits?new=1&leadId=${lead.id}`)}
              className="crm-btn crm-btn-secondary"
            >
              <CalendarPlus className="h-3.5 w-3.5" /> Schedule Visit
            </button>
            <Link to={`/leads/${lead.id}/edit`} className="crm-btn crm-btn-secondary">
              <Edit className="h-3.5 w-3.5" /> Edit
            </Link>
            {lead.stage !== 'Lost' && (
              <button type="button" onClick={() => setLostModal(true)} className="crm-btn crm-btn-secondary text-[var(--danger)]">
                <XCircle className="h-3.5 w-3.5" /> Mark Lost
              </button>
            )}
            <button type="button" onClick={handleConvertToCustomer} className="crm-btn crm-btn-primary">
              <UserCheck className="h-3.5 w-3.5" /> {lead.convertedCustomerId ? 'View Customer' : 'Convert to Customer'}
            </button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="crm-card p-4">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <StatusBadge status={lead.stage} />
              <StatusBadge status={lead.priority} />
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[#8a6a32]">
                Lead Score: {lead.leadScore}/100
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div><span className="text-[var(--text-secondary)]">Budget:</span> <strong className="tabular-nums">{formatINR(lead.minBudgetPaise)} – {formatINR(lead.maxBudgetPaise)}</strong></div>
              <div><span className="text-[var(--text-secondary)]">Requirement:</span> <strong>{lead.requirementType} • {lead.preferredCategory}</strong></div>
              <div><span className="text-[var(--text-secondary)]">Location:</span> <strong>{lead.preferredLocations.join(', ')}</strong></div>
              <div><span className="text-[var(--text-secondary)]">Timeline:</span> <strong>{lead.purchaseTimeline}</strong></div>
              <div><span className="text-[var(--text-secondary)]">Assigned To:</span> <strong>{employee?.name ?? '—'}</strong></div>
              <div><span className="text-[var(--text-secondary)]">Next Follow-up:</span> <strong>{formatDate(lead.nextFollowUpDate)}</strong></div>
            </div>
            {lead.lostReason && (
              <div className="mt-3 rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
                <strong>Lost Reason:</strong> {lead.lostReason}
              </div>
            )}
          </div>

          {/* Interactions */}
          <div className="crm-card p-4">
            <h3 className="text-sm font-bold mb-3">Communication &amp; Interaction Log</h3>
            <div className="flex gap-2 mb-3">
              <input
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log a call summary, customer preference, or follow-up note..."
                className="crm-input text-xs"
              />
              <button type="button" onClick={handleAddInteraction} className="crm-btn crm-btn-primary text-xs">
                <MessageSquarePlus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {interactions.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-3">No interactions logged yet.</p>
              ) : (
                interactions.map((item) => (
                  <div key={item.id} className="py-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[var(--primary)]">{item.type}</span>
                      <span className="text-[11px] text-[var(--text-secondary)]">{formatRelative(item.interactionDate)}</span>
                    </div>
                    <p className="mt-0.5 text-[var(--text-primary)]">{item.summary}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Matched Properties */}
          <div className="crm-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[var(--accent)]" /> Recommended Properties (Rule-Based)
              </h3>
              <Link to="/properties/matching" className="text-xs font-semibold text-[var(--primary)] hover:underline">
                View All Matches
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {matches.map(({ property, score }) => (
                <Link
                  key={property.id}
                  to={`/properties/${property.id}`}
                  className="flex gap-2.5 rounded-lg border border-[var(--border)] p-2.5 hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <img src={property.coverImage} alt={property.title} className="h-14 w-20 rounded object-cover shrink-0" />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="font-semibold truncate">{property.title}</div>
                    <div className="text-[var(--text-secondary)]">{property.city} • {formatINR(property.askingPricePaise)}</div>
                    <div className="mt-1 text-[11px] font-bold text-[var(--success)]">{score}% Match</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Score Breakdown Sidebar */}
        <div className="crm-card p-4 h-fit">
          <h3 className="text-sm font-bold mb-1">Lead Score Breakdown</h3>
          <p className="text-[11px] text-[var(--text-secondary)] mb-3">
            Transparent rule-based scoring (75+ Hot, 45–74 Warm, 0–44 Cold)
          </p>
          <div className="space-y-2.5">
            {scoreBreakdown?.factors.map((f) => (
              <div key={f.label} className="text-xs">
                <div className="flex justify-between mb-1">
                  <span className="text-[var(--text-secondary)]">{f.label}</span>
                  <span className="font-bold tabular-nums">{f.score} / {f.max}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--primary)]"
                    style={{ width: `${f.max ? (f.score / f.max) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={lostModal}
        onClose={() => setLostModal(false)}
        title="Mark Lead as Lost"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setLostModal(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleMarkLost} className="crm-btn crm-btn-danger">Confirm Lost</button>
          </>
        }
      >
        <label className="crm-label">Loss Reason *</label>
        <select value={lostReason} onChange={(e) => setLostReason(e.target.value)} className="crm-input">
          {LOST_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </Modal>
    </div>
  );
}
