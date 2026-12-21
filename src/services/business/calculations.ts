import {
  DEFAULT_LEAD_SCORING_WEIGHTS,
  DEFAULT_PRIORITY_THRESHOLDS,
  DEFAULT_STAGE_PROBABILITIES,
} from '@/config/constants';
import type {
  Lead,
  LeadPriority,
  LeadStage,
  Payment,
  Property,
  QuotationLineItem,
  Refund,
} from '@/types/models';
import { addPaise, percentOfPaise, subtractPaise } from '@/utils/money';

export interface LeadScoreWeights {
  contactVerified: number;
  requirementDefined: number;
  budgetDefined: number;
  timelineDefined: number;
  engagementHistory: number;
  completedSiteVisit: number;
  financingReady: number;
}

export interface LeadScoreBreakdown {
  total: number;
  priority: LeadPriority;
  factors: { label: string; score: number; max: number }[];
}

export function calculateLeadScore(
  lead: Partial<Lead>,
  options?: {
    interactionCount?: number;
    hasCompletedVisit?: boolean;
    weights?: LeadScoreWeights;
    thresholds?: { hot: number; warm: number };
  }
): LeadScoreBreakdown {
  const weights = options?.weights ?? DEFAULT_LEAD_SCORING_WEIGHTS;
  const thresholds = options?.thresholds ?? DEFAULT_PRIORITY_THRESHOLDS;
  const interactions = options?.interactionCount ?? 0;
  const hasCompletedVisit =
    options?.hasCompletedVisit ??
    (lead.stage === 'Site visit completed' ||
      lead.stage === 'Negotiation' ||
      lead.stage === 'Booking pending' ||
      lead.stage === 'Converted');

  const contactScore =
    lead.phone && lead.email ? weights.contactVerified : lead.phone ? Math.round(weights.contactVerified * 0.7) : 0;

  const reqParts = [
    Boolean(lead.preferredCategory),
    Boolean(lead.preferredType),
    Boolean(lead.preferredLocations && lead.preferredLocations.length > 0),
  ].filter(Boolean).length;
  const requirementScore = Math.round((reqParts / 3) * weights.requirementDefined);

  const budgetScore =
    (lead.maxBudgetPaise ?? 0) > 0 && (lead.minBudgetPaise ?? 0) >= 0
      ? weights.budgetDefined
      : 0;

  let timelineMultiplier = 0.2;
  if (lead.purchaseTimeline === 'Immediate') timelineMultiplier = 1;
  else if (lead.purchaseTimeline === 'Within 30 days') timelineMultiplier = 0.85;
  else if (lead.purchaseTimeline === '1-3 months') timelineMultiplier = 0.65;
  else if (lead.purchaseTimeline === '3-6 months') timelineMultiplier = 0.4;
  const timelineScore = Math.round(weights.timelineDefined * timelineMultiplier);

  const engagementScore = Math.min(
    weights.engagementHistory,
    interactions >= 4
      ? weights.engagementHistory
      : interactions >= 2
      ? Math.round(weights.engagementHistory * 0.7)
      : interactions >= 1
      ? Math.round(weights.engagementHistory * 0.4)
      : 0
  );

  const visitScore = hasCompletedVisit ? weights.completedSiteVisit : 0;

  const financingScore = !lead.financingNeeded
    ? weights.financingReady
    : lead.loanReady
    ? Math.round(weights.financingReady * 0.9)
    : Math.round(weights.financingReady * 0.4);

  const factors = [
    { label: 'Verified contact', score: contactScore, max: weights.contactVerified },
    { label: 'Defined requirement', score: requirementScore, max: weights.requirementDefined },
    { label: 'Defined budget', score: budgetScore, max: weights.budgetDefined },
    { label: 'Purchase timeline', score: timelineScore, max: weights.timelineDefined },
    { label: 'Engagement history', score: engagementScore, max: weights.engagementHistory },
    { label: 'Completed site visit', score: visitScore, max: weights.completedSiteVisit },
    { label: 'Financing readiness', score: financingScore, max: weights.financingReady },
  ];

  const total = Math.min(100, factors.reduce((s, f) => s + f.score, 0));
  const priority: LeadPriority =
    total >= thresholds.hot ? 'Hot' : total >= thresholds.warm ? 'Warm' : 'Cold';

  return { total, priority, factors };
}

export interface PropertyMatchResult {
  property: Property;
  score: number;
  matchedCriteria: string[];
  unmatchedCriteria: string[];
}

export function matchPropertiesForLead(
  lead: Lead,
  properties: Property[],
  includeUnavailable = false
): PropertyMatchResult[] {
  const targetTx =
    lead.requirementType === 'Rent'
      ? 'rent'
      : lead.requirementType === 'Lease'
      ? 'lease'
      : 'sale';

  return properties
    .filter((p) => {
      if (includeUnavailable) return p.status !== 'Archived';
      return p.status === 'Available' || p.status === 'Under negotiation';
    })
    .map((property) => {
      let score = 0;
      const matched: string[] = [];
      const unmatched: string[] = [];

      // Transaction type (20)
      if (property.transactionType === targetTx) {
        score += 20;
        matched.push(`Transaction: ${targetTx}`);
      } else {
        unmatched.push(`Transaction: ${property.transactionType} (wanted ${targetTx})`);
      }

      // Category (20)
      if (property.category === lead.preferredCategory) {
        score += 20;
        matched.push(`Category: ${property.category}`);
      } else {
        unmatched.push(`Category: ${property.category}`);
      }

      // Property type (15)
      if (!lead.preferredType || property.type === lead.preferredType) {
        score += 15;
        matched.push(`Type: ${property.type}`);
      } else {
        unmatched.push(`Type: ${property.type}`);
      }

      // Location (15)
      const locMatch =
        lead.preferredLocations.length === 0 ||
        lead.preferredLocations.some(
          (loc) =>
            property.city.toLowerCase().includes(loc.toLowerCase()) ||
            property.areaName.toLowerCase().includes(loc.toLowerCase()) ||
            property.district.toLowerCase().includes(loc.toLowerCase())
        );
      if (locMatch) {
        score += 15;
        matched.push(`Location: ${property.city}`);
      } else {
        unmatched.push(`Location: ${property.city}`);
      }

      // Budget (20)
      const price = property.transactionType === 'rent' ? property.monthlyRentPaise ?? property.askingPricePaise : property.askingPricePaise;
      if (lead.maxBudgetPaise <= 0 || (price >= lead.minBudgetPaise * 0.85 && price <= lead.maxBudgetPaise * 1.1)) {
        score += 20;
        matched.push('Within budget');
      } else {
        unmatched.push('Outside budget range');
      }

      // Bedrooms (5)
      if (!lead.bedrooms || property.bedrooms >= lead.bedrooms) {
        score += 5;
        if (lead.bedrooms) matched.push(`${property.bedrooms} BHK`);
      } else {
        unmatched.push(`${property.bedrooms} BHK (wanted ${lead.bedrooms}+)`);
      }

      // Facing (5)
      if (!lead.facingPreference || property.facing === lead.facingPreference) {
        score += 5;
        if (lead.facingPreference) matched.push(`${property.facing} facing`);
      } else {
        unmatched.push(`${property.facing} facing`);
      }

      return { property, score, matchedCriteria: matched, unmatchedCriteria: unmatched };
    })
    .sort((a, b) => b.score - a.score);
}

export interface QuotationCalculationInput {
  pricingAreaSqft: number;
  ratePerSqftPaise: number;
  fixedBasePricePaise?: number;
  discountType: 'Fixed' | 'Percentage';
  discountValue: number;
  registrationEstimatePaise?: number;
  maintenanceChargePaise?: number;
  parkingChargePaise?: number;
  developmentChargePaise?: number;
  brokeragePaise?: number;
  taxPct?: number;
  lineItems?: QuotationLineItem[];
}

export function calculateQuotationTotals(input: QuotationCalculationInput) {
  const basePricePaise =
    input.fixedBasePricePaise !== undefined && input.fixedBasePricePaise > 0
      ? Math.round(input.fixedBasePricePaise)
      : Math.round(input.pricingAreaSqft * input.ratePerSqftPaise);

  const discountAmountPaise =
    input.discountType === 'Percentage'
      ? Math.min(basePricePaise, percentOfPaise(basePricePaise, Math.max(0, input.discountValue)))
      : Math.min(basePricePaise, Math.max(0, Math.round(input.discountValue)));

  const discountedBasePaise = subtractPaise(basePricePaise, discountAmountPaise);
  const lineItemsTotal = (input.lineItems ?? []).reduce((s, li) => s + li.amountPaise, 0);
  const additionalChargesPaise = addPaise(
    input.registrationEstimatePaise ?? 0,
    input.maintenanceChargePaise ?? 0,
    input.parkingChargePaise ?? 0,
    input.developmentChargePaise ?? 0,
    input.brokeragePaise ?? 0,
    lineItemsTotal
  );
  const taxAmountPaise = percentOfPaise(discountedBasePaise, Math.max(0, input.taxPct ?? 0));
  const totalAmountPaise = addPaise(discountedBasePaise, additionalChargesPaise, taxAmountPaise);

  return {
    basePricePaise,
    discountAmountPaise,
    discountedBasePaise,
    additionalChargesPaise,
    taxAmountPaise,
    totalAmountPaise,
  };
}

export function calculateWeightedPipeline(
  leads: Lead[],
  stageProbabilities: Record<LeadStage, number> = DEFAULT_STAGE_PROBABILITIES
) {
  let estimatedTotalPaise = 0;
  let weightedTotalPaise = 0;

  for (const lead of leads) {
    if (lead.stage === 'Lost' || lead.stage === 'Converted') continue;
    const value = lead.estimatedDealValuePaise || lead.maxBudgetPaise || 0;
    const prob = stageProbabilities[lead.stage] ?? 0;
    estimatedTotalPaise += value;
    weightedTotalPaise += percentOfPaise(value, prob);
  }

  return { estimatedTotalPaise, weightedTotalPaise };
}

export function calculateNetPaidForBooking(
  bookingId: string,
  payments: Payment[],
  refunds: Refund[]
): number {
  const confirmedPaid = payments
    .filter((p) => p.bookingId === bookingId && p.status === 'Confirmed' && p.category !== 'Security deposit')
    .reduce((sum, p) => sum + p.amountPaise, 0);

  const refunded = refunds
    .filter((r) => r.bookingId === bookingId && (r.status === 'Approved' || r.status === 'Recorded as refunded'))
    .reduce((sum, r) => sum + r.amountPaise, 0);

  return Math.max(0, confirmedPaid - refunded);
}

export function calculateCommissionPaise(
  eligibleBasePaise: number,
  ratePct: number,
  splitPct = 100
): number {
  if (splitPct < 0 || splitPct > 100) {
    throw new Error('Commission split percentage must be between 0 and 100.');
  }
  const gross = percentOfPaise(eligibleBasePaise, ratePct);
  return percentOfPaise(gross, splitPct);
}

export function calculateCampaignMetrics(params: {
  spendPaise: number;
  attributedLeads: number;
  qualifiedLeads: number;
  confirmedBookings: number;
  convertedLeads: number;
  attributedRevenuePaise: number;
}) {
  const { spendPaise, attributedLeads, qualifiedLeads, confirmedBookings, convertedLeads, attributedRevenuePaise } = params;
  return {
    cplPaise: attributedLeads > 0 ? Math.round(spendPaise / attributedLeads) : 0,
    cpqlPaise: qualifiedLeads > 0 ? Math.round(spendPaise / qualifiedLeads) : 0,
    cpbPaise: confirmedBookings > 0 ? Math.round(spendPaise / confirmedBookings) : 0,
    conversionRatePct: attributedLeads > 0 ? Number(((convertedLeads / attributedLeads) * 100).toFixed(1)) : 0,
    roas: spendPaise > 0 ? Number((attributedRevenuePaise / spendPaise).toFixed(2)) : 0,
  };
}

export function calculateTargetAchievementPct(actual: number, target: number): number {
  if (!target || target <= 0) return 0;
  return Number(((actual / target) * 100).toFixed(1));
}

export function detectDuplicateLeads(
  candidate: { phone: string; email?: string; fullName?: string },
  existing: Lead[],
  excludeId?: string
): Lead[] {
  const norm = candidate.phone.replace(/\D/g, '').slice(-10);
  const emailLower = candidate.email?.trim().toLowerCase();
  return existing.filter((lead) => {
    if (excludeId && lead.id === excludeId) return false;
    if (norm.length >= 10 && lead.normalizedPhone === norm) return true;
    if (emailLower && lead.email && lead.email.toLowerCase() === emailLower) return true;
    return false;
  });
}
