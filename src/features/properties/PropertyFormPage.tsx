import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import {
  COMMON_AMENITIES,
  CONSTRUCTION_STATUSES,
  FACING_DIRECTIONS,
  FURNISHING_STATUSES,
  PROPERTY_CATEGORIES,
  PROPERTY_IMAGE_FALLBACKS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  TAMIL_NADU_CITIES,
} from '@/config/constants';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { AreaUnit, Property } from '@/types/models';
import { calcPricePerSqftPaise, fromSqft, toSqft } from '@/utils/area';
import { createId, nowISO, todayISO } from '@/utils/format';
import { formatINR, paiseToRupees, rupeesToPaise } from '@/utils/money';

const propertySchema = z
  .object({
    title: z.string().min(3, 'Property title is required'),
    description: z.string().optional(),
    category: z.enum(['Residential', 'Commercial', 'Land', 'Agricultural', 'Industrial']),
    type: z.string().min(1),
    transactionType: z.enum(['sale', 'rent', 'lease']),
    ownershipType: z.enum(['individual', 'builder', 'developer', 'company']),
    ownerId: z.string().optional(),
    projectId: z.string().optional(),
    assignedEmployeeId: z.string().optional(),
    branchId: z.string().min(1),
    areaName: z.string().min(2, 'Area / locality is required'),
    city: z.string().min(2, 'City is required'),
    district: z.string().min(2, 'District is required'),
    pincode: z.string().min(6, 'Valid 6-digit pincode required'),
    landmark: z.string().optional(),
    landAreaValue: z.number().min(0),
    builtUpAreaValue: z.number().min(0),
    displayAreaUnit: z.enum(['sqft', 'sqm', 'acre', 'cent', 'ground', 'hectare']),
    bedrooms: z.number().min(0),
    bathrooms: z.number().min(0),
    facing: z.string(),
    furnishing: z.string(),
    constructionStatus: z.string(),
    askingPriceRupees: z.number().positive('Asking price must be positive'),
    minNegotiableRupees: z.number().min(0),
    monthlyRentRupees: z.number().min(0).optional(),
    brokeragePct: z.number().min(0).max(20),
    surveyNumber: z.string().optional(),
    pattaNumber: z.string().optional(),
    reraNumber: z.string().optional(),
    status: z.string(),
    coverImage: z.string().optional(),
  })
  .refine((d) => d.minNegotiableRupees <= d.askingPriceRupees, {
    message: 'Minimum negotiable price cannot exceed asking price',
    path: ['minNegotiableRupees'],
  });

type PropertyFormValues = z.infer<typeof propertySchema>;

export function PropertyFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const activeUserId = useAppStore((s) => s.activeUserId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const activeBranchId = useAppStore((s) => s.activeBranchId);

  const existing = useLiveQuery(() => (id ? db.properties.get(id) : undefined), [id]);
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const owners = useLiveQuery(() => db.owners.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'Residential',
      type: 'Apartment',
      transactionType: 'sale',
      ownershipType: 'individual',
      branchId: activeBranchId !== 'ALL' ? activeBranchId : 'br-salem',
      areaName: '',
      city: 'Salem',
      district: 'Salem',
      pincode: '636004',
      landAreaValue: 1200,
      builtUpAreaValue: 1200,
      displayAreaUnit: 'sqft',
      bedrooms: 2,
      bathrooms: 2,
      facing: 'East',
      furnishing: 'Semi-furnished',
      constructionStatus: 'Ready to move',
      askingPriceRupees: 4500000,
      minNegotiableRupees: 4200000,
      monthlyRentRupees: 0,
      brokeragePct: 2,
      status: 'Available',
      coverImage: PROPERTY_IMAGE_FALLBACKS[0],
    },
  });

  useEffect(() => {
    if (existing) {
      reset({
        title: existing.title,
        description: existing.description,
        category: existing.category,
        type: existing.type,
        transactionType: existing.transactionType,
        ownershipType: existing.ownershipType,
        ownerId: existing.ownerId ?? '',
        projectId: existing.projectId ?? '',
        assignedEmployeeId: existing.assignedEmployeeId ?? '',
        branchId: existing.branchId ?? 'br-salem',
        areaName: existing.areaName,
        city: existing.city,
        district: existing.district,
        pincode: existing.pincode,
        landmark: existing.landmark ?? '',
        landAreaValue: fromSqft(existing.landAreaSqft, existing.displayAreaUnit),
        builtUpAreaValue: fromSqft(existing.builtUpAreaSqft, existing.displayAreaUnit),
        displayAreaUnit: existing.displayAreaUnit,
        bedrooms: existing.bedrooms,
        bathrooms: existing.bathrooms,
        facing: existing.facing,
        furnishing: existing.furnishing,
        constructionStatus: existing.constructionStatus,
        askingPriceRupees: paiseToRupees(existing.askingPricePaise),
        minNegotiableRupees: paiseToRupees(existing.minNegotiablePricePaise),
        monthlyRentRupees: paiseToRupees(existing.monthlyRentPaise ?? 0),
        brokeragePct: existing.brokeragePct,
        surveyNumber: existing.surveyNumber ?? '',
        pattaNumber: existing.pattaNumber ?? '',
        reraNumber: existing.reraNumber ?? '',
        status: existing.status,
        coverImage: existing.coverImage,
      });
    }
  }, [existing, reset]);

  const watchPrice = watch('askingPriceRupees');
  const watchLand = watch('landAreaValue');
  const watchBuilt = watch('builtUpAreaValue');
  const watchUnit = watch('displayAreaUnit') as AreaUnit;

  const pricingSqft = toSqft(watchBuilt > 0 ? watchBuilt : watchLand, watchUnit);
  const previewRate = calcPricePerSqftPaise(rupeesToPaise(watchPrice || 0), pricingSqft);

  const onSubmit = async (values: PropertyFormValues) => {
    const landAreaSqft = toSqft(values.landAreaValue, values.displayAreaUnit);
    const builtUpAreaSqft = toSqft(values.builtUpAreaValue, values.displayAreaUnit);
    const askingPricePaise = rupeesToPaise(values.askingPriceRupees);
    const minNegotiablePricePaise = rupeesToPaise(values.minNegotiableRupees);
    const pricePerSqftPaise = calcPricePerSqftPaise(askingPricePaise, builtUpAreaSqft || landAreaSqft);
    const ts = nowISO();

    if (isEdit && existing) {
      await db.properties.update(existing.id, {
        title: values.title,
        description: values.description ?? '',
        category: values.category,
        type: values.type as Property['type'],
        transactionType: values.transactionType,
        ownershipType: values.ownershipType,
        ownerId: values.ownerId || undefined,
        projectId: values.projectId || undefined,
        assignedEmployeeId: values.assignedEmployeeId || undefined,
        branchId: values.branchId,
        areaName: values.areaName,
        city: values.city,
        district: values.district,
        pincode: values.pincode,
        landmark: values.landmark,
        landAreaSqft,
        builtUpAreaSqft,
        displayAreaUnit: values.displayAreaUnit,
        bedrooms: values.bedrooms,
        bathrooms: values.bathrooms,
        facing: values.facing,
        furnishing: values.furnishing,
        constructionStatus: values.constructionStatus,
        askingPricePaise,
        minNegotiablePricePaise,
        pricePerSqftPaise,
        monthlyRentPaise: values.monthlyRentRupees ? rupeesToPaise(values.monthlyRentRupees) : undefined,
        brokeragePct: values.brokeragePct,
        surveyNumber: values.surveyNumber,
        pattaNumber: values.pattaNumber,
        reraNumber: values.reraNumber,
        status: values.status as Property['status'],
        coverImage: values.coverImage || PROPERTY_IMAGE_FALLBACKS[0],
        updatedAt: ts,
        updatedBy: activeUserId,
      });
      await logActivity({
        userId: activeUserId,
        userName: activeUserName,
        action: 'PROPERTY_UPDATED',
        entityType: 'property',
        entityId: existing.id,
        entityRef: existing.refNo,
        description: `Updated property ${existing.refNo} (${values.title})`,
      });
      toast.success('Property updated');
      navigate(`/properties/${existing.id}`);
    } else {
      const refNo = await nextRefNumber('PROP');
      const newId = createId();
      await db.properties.add({
        id: newId,
        refNo,
        title: values.title,
        description: values.description ?? '',
        category: values.category,
        type: values.type as Property['type'],
        transactionType: values.transactionType,
        ownershipType: values.ownershipType,
        ownerId: values.ownerId || undefined,
        projectId: values.projectId || undefined,
        assignedEmployeeId: values.assignedEmployeeId || activeUserId,
        branchId: values.branchId,
        areaName: values.areaName,
        city: values.city,
        district: values.district,
        state: 'Tamil Nadu',
        pincode: values.pincode,
        landmark: values.landmark,
        landAreaSqft,
        builtUpAreaSqft,
        displayAreaUnit: values.displayAreaUnit,
        bedrooms: values.bedrooms,
        bathrooms: values.bathrooms,
        balconies: values.bedrooms > 0 ? 1 : 0,
        floors: 1,
        facing: values.facing,
        furnishing: values.furnishing,
        parking: 'Available',
        constructionStatus: values.constructionStatus,
        amenities: COMMON_AMENITIES.slice(0, 5),
        askingPricePaise,
        minNegotiablePricePaise,
        pricePerSqftPaise,
        monthlyRentPaise: values.monthlyRentRupees ? rupeesToPaise(values.monthlyRentRupees) : undefined,
        brokeragePct: values.brokeragePct,
        negotiable: true,
        surveyNumber: values.surveyNumber,
        pattaNumber: values.pattaNumber,
        reraNumber: values.reraNumber,
        approvalStatus: 'Pending',
        ecStatus: 'Not checked',
        verificationStatus: 'Pending',
        coverImage: values.coverImage || PROPERTY_IMAGE_FALLBACKS[0],
        gallery: [values.coverImage || PROPERTY_IMAGE_FALLBACKS[0]],
        listingDate: todayISO(),
        status: values.status as Property['status'],
        featured: false,
        tags: [],
        createdAt: ts,
        updatedAt: ts,
        createdBy: activeUserId,
        updatedBy: activeUserId,
      });
      await logActivity({
        userId: activeUserId,
        userName: activeUserName,
        action: 'PROPERTY_CREATED',
        entityType: 'property',
        entityId: newId,
        entityRef: refNo,
        description: `Created property ${refNo} (${values.title})`,
      });
      toast.success(`Property ${refNo} created`);
      navigate(`/properties/${newId}`);
    }
  };

  return (
    <div>
      <PageHeader
        title={isEdit ? `Edit Property (${existing?.refNo ?? ''})` : 'Add New Property'}
        subtitle="Normalized area conversion uses Sq.Ft. internally (1 acre = 43,560 sq.ft, 1 cent = 435.6 sq.ft, 1 ground = 2,400 sq.ft)"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Properties', to: '/properties' },
          { label: isEdit ? 'Edit' : 'New' },
        ]}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="crm-card p-5">
          <h2 className="mb-3 text-sm font-bold text-[var(--text-primary)]">Basic Information</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="crm-label">Property Title *</label>
              <input {...register('title')} className="crm-input" placeholder="e.g. 3 BHK Corner Villa in Fairlands" />
              {errors.title && <p className="mt-0.5 text-[11px] text-[var(--danger)]">{errors.title.message}</p>}
            </div>
            <div>
              <label className="crm-label">Status</label>
              <select {...register('status')} className="crm-input">
                {PROPERTY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Category</label>
              <select {...register('category')} className="crm-input">
                {PROPERTY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Property Type</label>
              <select {...register('type')} className="crm-input">
                {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Transaction Type</label>
              <select {...register('transactionType')} className="crm-input">
                <option value="sale">Sale</option>
                <option value="rent">Rent</option>
                <option value="lease">Lease</option>
              </select>
            </div>
            <div>
              <label className="crm-label">Project (Optional)</label>
              <select {...register('projectId')} className="crm-input">
                <option value="">Independent Listing</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Property Owner</label>
              <select {...register('ownerId')} className="crm-input">
                <option value="">Select owner...</option>
                {owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Branch</label>
              <select {...register('branchId')} className="crm-input">
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Assigned Executive</label>
              <select {...register('assignedEmployeeId')} className="crm-input">
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="crm-label">Description</label>
              <textarea {...register('description')} rows={2} className="crm-input" placeholder="Key highlights, surroundings, approvals..." />
            </div>
          </div>
        </div>

        <div className="crm-card p-5">
          <h2 className="mb-3 text-sm font-bold text-[var(--text-primary)]">Location &amp; Specifications</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="crm-label">Area / Locality *</label>
              <input {...register('areaName')} className="crm-input" placeholder="e.g. Fairlands" />
            </div>
            <div>
              <label className="crm-label">City *</label>
              <select {...register('city')} className="crm-input">
                {TAMIL_NADU_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">District *</label>
              <input {...register('district')} className="crm-input" />
            </div>
            <div>
              <label className="crm-label">PIN Code *</label>
              <input {...register('pincode')} className="crm-input" />
            </div>
            <div>
              <label className="crm-label">Area Unit</label>
              <select {...register('displayAreaUnit')} className="crm-input">
                <option value="sqft">Square Feet (Sq.Ft)</option>
                <option value="sqm">Square Metres (Sq.M)</option>
                <option value="cent">Cents</option>
                <option value="ground">Grounds</option>
                <option value="acre">Acres</option>
                <option value="hectare">Hectares</option>
              </select>
            </div>
            <div>
              <label className="crm-label">Land Area ({watchUnit})</label>
              <input type="number" step="0.01" {...register('landAreaValue', { valueAsNumber: true })} className="crm-input tabular-nums" />
            </div>
            <div>
              <label className="crm-label">Built-up Area ({watchUnit})</label>
              <input type="number" step="0.01" {...register('builtUpAreaValue', { valueAsNumber: true })} className="crm-input tabular-nums" />
            </div>
            <div>
              <label className="crm-label">Normalized Area</label>
              <div className="crm-input bg-[var(--surface-muted)] tabular-nums font-semibold">
                {pricingSqft.toLocaleString('en-IN')} sq.ft
              </div>
            </div>
            <div>
              <label className="crm-label">Bedrooms</label>
              <input type="number" {...register('bedrooms', { valueAsNumber: true })} className="crm-input" />
            </div>
            <div>
              <label className="crm-label">Bathrooms</label>
              <input type="number" {...register('bathrooms', { valueAsNumber: true })} className="crm-input" />
            </div>
            <div>
              <label className="crm-label">Facing</label>
              <select {...register('facing')} className="crm-input">
                {FACING_DIRECTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Furnishing</label>
              <select {...register('furnishing')} className="crm-input">
                {FURNISHING_STATUSES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Construction Status</label>
              <select {...register('constructionStatus')} className="crm-input">
                {CONSTRUCTION_STATUSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Survey Number</label>
              <input {...register('surveyNumber')} className="crm-input" />
            </div>
            <div>
              <label className="crm-label">Patta Number</label>
              <input {...register('pattaNumber')} className="crm-input" />
            </div>
            <div>
              <label className="crm-label">RERA Ref (Demo)</label>
              <input {...register('reraNumber')} className="crm-input" />
            </div>
          </div>
        </div>

        <div className="crm-card p-5">
          <h2 className="mb-3 text-sm font-bold text-[var(--text-primary)]">Pricing &amp; Financial Details (INR)</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="crm-label">Asking Price (₹) *</label>
              <input type="number" {...register('askingPriceRupees', { valueAsNumber: true })} className="crm-input tabular-nums" />
              {errors.askingPriceRupees && <p className="mt-0.5 text-[11px] text-[var(--danger)]">{errors.askingPriceRupees.message}</p>}
            </div>
            <div>
              <label className="crm-label">Min Negotiable (₹)</label>
              <input type="number" {...register('minNegotiableRupees', { valueAsNumber: true })} className="crm-input tabular-nums" />
              {errors.minNegotiableRupees && <p className="mt-0.5 text-[11px] text-[var(--danger)]">{errors.minNegotiableRupees.message}</p>}
            </div>
            <div>
              <label className="crm-label">Calculated Rate / Sq.Ft.</label>
              <div className="crm-input bg-[var(--surface-muted)] tabular-nums font-semibold text-[var(--primary)]">
                {formatINR(previewRate)} / sq.ft
              </div>
            </div>
            <div>
              <label className="crm-label">Brokerage (%)</label>
              <input type="number" step="0.1" {...register('brokeragePct', { valueAsNumber: true })} className="crm-input tabular-nums" />
            </div>
            <div>
              <label className="crm-label">Monthly Rent (if rent/lease)</label>
              <input type="number" {...register('monthlyRentRupees', { valueAsNumber: true })} className="crm-input tabular-nums" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="crm-label">Cover Image URL</label>
              <input {...register('coverImage')} className="crm-input" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={() => navigate('/properties')} className="crm-btn crm-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="crm-btn crm-btn-primary">
            <Save className="h-3.5 w-3.5" /> {isEdit ? 'Save Changes' : 'Create Property'}
          </button>
        </div>
      </form>
    </div>
  );
}
