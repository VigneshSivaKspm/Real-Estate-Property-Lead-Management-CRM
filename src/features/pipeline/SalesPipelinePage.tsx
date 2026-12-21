import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { List, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DEFAULT_STAGE_PROBABILITIES } from '@/config/constants';
import { db, logActivity } from '@/database/db';
import { calculateWeightedPipeline } from '@/services/business/calculations';
import { useAppStore } from '@/stores/appStore';
import type { Lead, LeadStage } from '@/types/models';
import { nowISO } from '@/utils/format';
import { formatINRCompact } from '@/utils/money';

const PIPELINE_STAGES: LeadStage[] = [
  'New enquiry',
  'Contacted',
  'Qualified',
  'Property suggested',
  'Site visit scheduled',
  'Site visit completed',
  'Negotiation',
  'Booking pending',
  'Converted',
];

function LeadCard({ lead, onOpen }: { lead: Lead; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: lead.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onOpen}
      className={`rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-xs cursor-grab active:cursor-grabbing hover:border-[var(--primary)]/50 transition-colors ${
        isDragging ? 'opacity-40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-1.5">
        <span className="text-xs font-bold text-[var(--text-primary)] truncate">{lead.fullName}</span>
        <StatusBadge status={lead.priority} className="px-1.5 py-0 text-[9px]" />
      </div>
      <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
        {lead.refNo} • {lead.preferredCategory}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] font-semibold tabular-nums">
        <span className="text-[var(--primary)]">{formatINRCompact(lead.maxBudgetPaise)}</span>
        <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px]">
          Score {lead.leadScore}
        </span>
      </div>
    </div>
  );
}

function StageColumn({
  stage,
  leads,
  probability,
  onOpenLead,
}: {
  stage: LeadStage;
  leads: Lead[];
  probability: number;
  onOpenLead: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const totalVal = leads.reduce((s, l) => s + (l.estimatedDealValuePaise || l.maxBudgetPaise), 0);

  return (
    <div
      ref={setNodeRef}
      className={`flex w-[264px] shrink-0 flex-col rounded-xl border bg-[var(--surface-muted)]/60 max-h-[calc(100vh-230px)] ${
        isOver ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/20' : 'border-[var(--border)]'
      }`}
    >
      <div className="border-b border-[var(--border)] p-2.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs font-bold text-[var(--text-primary)] truncate">{stage}</span>
          <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[10px] font-bold tabular-nums border border-[var(--border)]">
            {leads.length}
          </span>
        </div>
        <div className="mt-0.5 flex items-center justify-between text-[10px] text-[var(--text-secondary)] tabular-nums">
          <span>{formatINRCompact(totalVal)}</span>
          <span>{probability}% prob</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {leads.slice(0, 40).map((lead) => (
          <LeadCard key={lead.id} lead={lead} onOpen={() => onOpenLead(lead.id)} />
        ))}
      </div>
    </div>
  );
}

export function SalesPipelinePage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [search, setSearch] = useState('');
  const [activeLead, setActiveLead] = useState<Lead | null>(null);

  const allLeads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allLeads.filter((l) => {
      if (l.stage === 'Lost') return false;
      if (activeBranchId !== 'ALL' && l.branchId !== activeBranchId) return false;
      if (q && !l.fullName.toLowerCase().includes(q) && !l.refNo.toLowerCase().includes(q) && !l.city.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allLeads, activeBranchId, search]);

  const { estimatedTotalPaise, weightedTotalPaise } = useMemo(
    () => calculateWeightedPipeline(filtered, DEFAULT_STAGE_PROBABILITIES),
    [filtered]
  );

  const handleDragStart = (event: DragStartEvent) => {
    const lead = filtered.find((l) => l.id === event.active.id);
    setActiveLead(lead ?? null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveLead(null);
    const leadId = String(event.active.id);
    const newStage = event.over?.id as LeadStage | undefined;
    if (!newStage || !PIPELINE_STAGES.includes(newStage)) return;

    const lead = allLeads.find((l) => l.id === leadId);
    if (!lead || lead.stage === newStage) return;

    await db.leads.update(lead.id, { stage: newStage, updatedAt: nowISO() });
    await logActivity({
      userId: activeUserId,
      userName: activeUserName,
      action: 'LEAD_STAGE_CHANGED',
      entityType: 'lead',
      entityId: lead.id,
      entityRef: lead.refNo,
      previousValue: lead.stage,
      newValue: newStage,
      description: `Moved ${lead.refNo} from ${lead.stage} to ${newStage}`,
    });
    toast.success(`${lead.fullName} moved to ${newStage}`);
  };

  return (
    <div>
      <PageHeader
        title="Sales Pipeline"
        subtitle="Drag & drop leads across stages — weighted pipeline value is indicative only, not guaranteed revenue"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Leads', to: '/leads' },
          { label: 'Pipeline' },
        ]}
        actions={
          <>
            <Link to="/leads" className="crm-btn crm-btn-secondary">
              <List className="h-3.5 w-3.5" /> Table View
            </Link>
            <Link to="/leads/new" className="crm-btn crm-btn-primary">
              <Plus className="h-3.5 w-3.5" /> New Lead
            </Link>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter pipeline leads..."
            className="crm-input pl-8 py-1.5 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <div className="crm-card px-3 py-1.5">
            <span className="text-[var(--text-secondary)]">Estimated Pipeline: </span>
            <strong className="tabular-nums text-[var(--text-primary)]">{formatINRCompact(estimatedTotalPaise)}</strong>
          </div>
          <div className="crm-card px-3 py-1.5">
            <span className="text-[var(--text-secondary)]">Weighted Value: </span>
            <strong className="tabular-nums text-[var(--primary)]">{formatINRCompact(weightedTotalPaise)}</strong>
          </div>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-3 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => (
            <StageColumn
              key={stage}
              stage={stage}
              probability={DEFAULT_STAGE_PROBABILITIES[stage]}
              leads={filtered.filter((l) => l.stage === stage)}
              onOpenLead={(lid) => navigate(`/leads/${lid}`)}
            />
          ))}
        </div>
        <DragOverlay>
          {activeLead && (
            <div className="w-[248px] rounded-lg border border-[var(--primary)] bg-[var(--surface)] p-2.5 shadow-xl">
              <div className="text-xs font-bold">{activeLead.fullName}</div>
              <div className="text-[10px] text-[var(--text-secondary)]">{activeLead.refNo}</div>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
