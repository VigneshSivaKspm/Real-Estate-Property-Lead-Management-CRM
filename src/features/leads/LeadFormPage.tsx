import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Save } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { LEAD_SOURCES, LEAD_STAGES, PROPERTY_CATEGORIES, PROPERTY_TYPES, TAMIL_NADU_CITIES } from '@/config/constants';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { calculateLeadScore, detectDuplicateLeads } from '@/services/business/calculations';
import { useAppStore } from '@/stores/appStore';
import type { Lead } from '@/types/models';
import { createId, isValidIndianPhone, normalizeIndianPhone, nowISO, todayISO } from '@/utils/format';
import { paiseToRupees, rupeesToPaise } from '@/utils/money';

const leadSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    phone: z.string().refine((v) => isValidIndianPhone(v), 'Enter a valid 10-digit Indian mobile number'),
    email: z.string().email('Invalid email').optional().or(z.literal('')),
    city: z.string().min(2),
    requirementType: z.enum(['Buy', 'Rent', 'Lease', 'Invest']),
    preferredCategory: z.enum(['Residential', 'Commercial', 'Land', 'Agricultural', 'Industrial']),
    preferredType: z.string().optional(),
    preferredProjectId: z.string().optional(),
    minBudgetRupees: z.number().min(0),
    maxBudgetRupees: z.number().min(0),
    bedrooms: z.number().min(0).optional(),
    purchaseTimeline: z.enum(['Immediate', 'Within 30 days', '1-3 months', '3-6 months', '6+ months']),
    financingNeeded: z.boolean(),
    loanReady: z.boolean(),
    source: z.string(),
    campaignId: z.string().optional(),
    assignedEmployeeId: z.string(),
    stage: z.string(),
    nextFollowUpDate: z.string().optional(),
    notes: z.string().optional(),
  })
  .refine((d) => d.maxBudgetRupees >= d.minBudgetRupees, {
    message: 'Maximum budget cannot be less than minimum budget',
    path: ['maxBudgetRupees'],
  });

type FormValues = z.infer<typeof leadSchema>;

export function LeadFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const [duplicates, setDuplicates] = useState<Lead[]>([]);

  const existing = useLiveQuery(() => (id ? db.leads.get(id) : undefined), [id]);
  const allLeads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      city: 'Salem',
      requirementType: 'Buy',
      preferredCategory: 'Residential',
      preferredType: 'Apartment',
      minBudgetRupees: 3500000,
      maxBudgetRupees: 6000000,
      bedrooms: 3,
      purchaseTimeline: '1-3 months',
      financingNeeded: true,
      loanReady: false,
      source: 'Website',
      assignedEmployeeId: 'emp-006',
      stage: 'New enquiry',
      nextFollowUpDate: todayISO(),
      notes: '',
    },
  });

  useEffect(() => {
    if (existing) {
      reset({
        fullName: existing.fullName,
        phone: existing.phone,
        email: existing.email ?? '',
        city: existing.city,
        requirementType: existing.requirementType,
        preferredCategory: existing.preferredCategory,
        preferredType: existing.preferredType ?? '',
        preferredProjectId: existing.preferredProjectId ?? '',
        minBudgetRupees: paiseToRupees(existing.minBudgetPaise),
        maxBudgetRupees: paiseToRupees(existing.maxBudgetPaise),
        bedrooms: existing.bedrooms ?? 2,
        purchaseTimeline: existing.purchaseTimeline,
        financingNeeded: existing.financingNeeded,
        loanReady: existing.loanReady,
        source: existing.source,
        campaignId: existing.campaignId ?? '',
        assignedEmployeeId: existing.assignedEmployeeId,
        stage: existing.stage,
        nextFollowUpDate: existing.nextFollowUpDate ?? '',
        notes: existing.notes ?? '',
      });
    }
  }, [existing, reset]);

  const watchPhone = watch('phone');
  const watchEmail = watch('email');

  useEffect(() => {
    if (watchPhone && watchPhone.replace(/\D/g, '').length >= 10) {
      const dups = detectDuplicateLeads({ phone: watchPhone, email: watchEmail }, allLeads, id);
      setDuplicates(dups);
    } else {
      setDuplicates([]);
    }
  }, [watchPhone, watchEmail, allLeads, id]);

  const onSubmit = async (values: FormValues) => {
    const minBudgetPaise = rupeesToPaise(values.minBudgetRupees);
    const maxBudgetPaise = rupeesToPaise(values.maxBudgetRupees);
    const score = calculateLeadScore({
      phone: values.phone,
      email: values.email || undefined,
      preferredCategory: values.preferredCategory,
      preferredType: values.preferredType as Lead['preferredType'],
      preferredLocations: [values.city],
      minBudgetPaise,
      maxBudgetPaise,
      purchaseTimeline: values.purchaseTimeline,
      financingNeeded: values.financingNeeded,
      loanReady: values.loanReady,
      stage: values.stage as Lead['stage'],
    });
    const ts = nowISO();

    if (isEdit && existing) {
      await db.leads.update(existing.id, {
        fullName: values.fullName,
        phone: values.phone,
        normalizedPhone: normalizeIndianPhone(values.phone),
        email: values.email || undefined,
        city: values.city,
        requirementType: values.requirementType,
        preferredCategory: values.preferredCategory,
        preferredType: values.preferredType as Lead['preferredType'],
        preferredProjectId: values.preferredProjectId || undefined,
        preferredLocations: [values.city],
        minBudgetPaise,
        maxBudgetPaise,
        estimatedDealValuePaise: Math.round((minBudgetPaise + maxBudgetPaise) / 2),
        bedrooms: values.bedrooms,
        purchaseTimeline: values.purchaseTimeline,
        financingNeeded: values.financingNeeded,
        loanReady: values.loanReady,
        source: values.source as Lead['source'],
        campaignId: values.campaignId || undefined,
        assignedEmployeeId: values.assignedEmployeeId,
        stage: values.stage as Lead['stage'],
        leadScore: score.total,
        priority: score.priority,
        nextFollowUpDate: values.nextFollowUpDate || undefined,
        notes: values.notes,
        updatedAt: ts,
        updatedBy: activeUserId,
      });
      await logActivity({
        userId: activeUserId,
        userName: activeUserName,
        action: 'LEAD_UPDATED',
        entityType: 'lead',
        entityId: existing.id,
        entityRef: existing.refNo,
        description: `Updated lead ${existing.refNo} (${values.fullName})`,
      });
      toast.success('Lead updated');
      navigate(`/leads/${existing.id}`);
    } else {
      const refNo = await nextRefNumber('LEAD');
      const newId = createId();
      await db.leads.add({
        id: newId,
        refNo,
        fullName: values.fullName,
        phone: values.phone,
        normalizedPhone: normalizeIndianPhone(values.phone),
        email: values.email || undefined,
        city: values.city,
        preferredComm: 'Phone',
        requirementType: values.requirementType,
        preferredCategory: values.preferredCategory,
        preferredType: values.preferredType as Lead['preferredType'],
        preferredProjectId: values.preferredProjectId || undefined,
        preferredLocations: [values.city],
        minBudgetPaise,
        maxBudgetPaise,
        estimatedDealValuePaise: Math.round((minBudgetPaise + maxBudgetPaise) / 2),
        bedrooms: values.bedrooms,
        purchaseTimeline: values.purchaseTimeline,
        financingNeeded: values.financingNeeded,
        loanReady: values.loanReady,
        source: values.source as Lead['source'],
        campaignId: values.campaignId || undefined,
        assignedEmployeeId: values.assignedEmployeeId,
        branchId: activeBranchId !== 'ALL' ? activeBranchId : 'br-salem',
        stage: values.stage as Lead['stage'],
        priority: score.priority,
        leadScore: score.total,
        enquiryDate: todayISO(),
        nextFollowUpDate: values.nextFollowUpDate || undefined,
        shortlistedPropertyIds: [],
        tags: [score.priority],
        notes: values.notes,
        createdAt: ts,
        updatedAt: ts,
        createdBy: activeUserId,
        updatedBy: activeUserId,
      });
      await logActivity({
        userId: activeUserId,
        userName: activeUserName,
        action: 'LEAD_CREATED',
        entityType: 'lead',
        entityId: newId,
        entityRef: refNo,
        description: `Created lead ${refNo} (${values.fullName}, score ${score.total})`,
      });
      toast.success(`Lead ${refNo} created (Score: ${score.total} — ${score.priority})`);
      navigate(`/leads/${newId}`);
    }
  };

  return (
    <div>
      <PageHeader
        title={isEdit ? `Edit Lead (${existing?.refNo ?? ''})` : 'Create New Lead'}
        subtitle="Indian mobile validation, automatic duplicate detection & transparent rule-based lead scoring"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Leads', to: '/leads' },
          { label: isEdit ? 'Edit' : 'New' },
        ]}
      />

      {duplicates.length > 0 && (
        <div className="mb-4 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-3 text-xs text-[var(--warning)] flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <strong>Possible duplicate lead(s) detected:</strong>{' '}
            {duplicates.map((d) => `${d.fullName} (${d.refNo})`).join(', ')}. Review before creating a new enquiry.
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="crm-card p-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="crm-label">Full Name *</label>
            <input {...register('fullName')} className="crm-input" />
            {errors.fullName && <p className="mt-0.5 text-[11px] text-[var(--danger)]">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="crm-label">Primary Mobile (10-digit) *</label>
            <input {...register('phone')} className="crm-input" placeholder="9876543210" />
            {errors.phone && <p className="mt-0.5 text-[11px] text-[var(--danger)]">{errors.phone.message}</p>}
          </div>
          <div>
            <label className="crm-label">Email</label>
            <input {...register('email')} className="crm-input" />
            {errors.email && <p className="mt-0.5 text-[11px] text-[var(--danger)]">{errors.email.message}</p>}
          </div>
          <div>
            <label className="crm-label">Preferred City</label>
            <select {...register('city')} className="crm-input">
              {TAMIL_NADU_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Requirement Type</label>
            <select {...register('requirementType')} className="crm-input">
              {['Buy', 'Rent', 'Lease', 'Invest'].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Preferred Category</label>
            <select {...register('preferredCategory')} className="crm-input">
              {PROPERTY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Preferred Property Type</label>
            <select {...register('preferredType')} className="crm-input">
              {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Preferred Project</label>
            <select {...register('preferredProjectId')} className="crm-input">
              <option value="">Any Project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Purchase Timeline</label>
            <select {...register('purchaseTimeline')} className="crm-input">
              {['Immediate', 'Within 30 days', '1-3 months', '3-6 months', '6+ months'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Min Budget (₹)</label>
            <input type="number" {...register('minBudgetRupees', { valueAsNumber: true })} className="crm-input tabular-nums" />
          </div>
          <div>
            <label className="crm-label">Max Budget (₹)</label>
            <input type="number" {...register('maxBudgetRupees', { valueAsNumber: true })} className="crm-input tabular-nums" />
            {errors.maxBudgetRupees && <p className="mt-0.5 text-[11px] text-[var(--danger)]">{errors.maxBudgetRupees.message}</p>}
          </div>
          <div>
            <label className="crm-label">Bedrooms</label>
            <input type="number" {...register('bedrooms', { valueAsNumber: true })} className="crm-input" />
          </div>
          <div>
            <label className="crm-label">Lead Source</label>
            <select {...register('source')} className="crm-input">
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Marketing Campaign</label>
            <select {...register('campaignId')} className="crm-input">
              <option value="">Organic / None</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Assigned Executive</label>
            <select {...register('assignedEmployeeId')} className="crm-input">
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Stage</label>
            <select {...register('stage')} className="crm-input">
              {LEAD_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="crm-label">Next Follow-up Date</label>
            <input type="date" {...register('nextFollowUpDate')} className="crm-input" />
          </div>
          <div className="flex items-center gap-4 pt-5">
            <label className="inline-flex items-center gap-2 text-xs">
              <input type="checkbox" {...register('financingNeeded')} className="rounded accent-[var(--primary)]" />
              Needs Financing
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              <input type="checkbox" {...register('loanReady')} className="rounded accent-[var(--primary)]" />
              Loan Pre-approved
            </label>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="crm-label">Notes</label>
            <textarea {...register('notes')} rows={2} className="crm-input" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <button type="button" onClick={() => navigate('/leads')} className="crm-btn crm-btn-secondary">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="crm-btn crm-btn-primary">
            <Save className="h-3.5 w-3.5" /> {isEdit ? 'Save Lead' : 'Create Lead'}
          </button>
        </div>
      </form>
    </div>
  );
}
