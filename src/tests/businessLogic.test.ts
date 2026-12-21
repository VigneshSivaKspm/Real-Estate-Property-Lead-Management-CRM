import { describe, expect, it } from 'vitest';
import {
  calculateCampaignMetrics,
  calculateCommissionPaise,
  calculateLeadScore,
  calculateQuotationTotals,
  calculateTargetAchievementPct,
  calculateWeightedPipeline,
  detectDuplicateLeads,
  matchPropertiesForLead,
} from '@/services/business/calculations';
import type { Lead, Property } from '@/types/models';
import { calcPricePerSqftPaise, fromSqft, toSqft } from '@/utils/area';
import { escapeCsvCell, isValidIndianPhone, normalizeIndianPhone } from '@/utils/format';
import { allocateInstallments, amountInWordsINR, rupeesToPaise } from '@/utils/money';

describe('Area Conversions', () => {
  it('converts acres, cents, grounds, sqm, and hectares to sqft accurately', () => {
    expect(toSqft(1, 'acre')).toBe(43560);
    expect(toSqft(1, 'cent')).toBe(435.6);
    expect(toSqft(1, 'ground')).toBe(2400);
    expect(toSqft(1, 'ground', 2200)).toBe(2200);
    expect(Math.round(toSqft(10, 'sqm'))).toBe(108);
    expect(Math.round(toSqft(1, 'hectare'))).toBe(107639);
    expect(fromSqft(43560, 'acre')).toBe(1);
  });

  it('calculates price per sqft in paise safely', () => {
    expect(calcPricePerSqftPaise(rupeesToPaise(5000000), 1000)).toBe(rupeesToPaise(5000));
    expect(calcPricePerSqftPaise(rupeesToPaise(5000000), 0)).toBe(0);
  });
});

describe('Monetary Arithmetic & Installment Reconciliation', () => {
  it('allocates installments without losing paise to rounding', () => {
    const total = 1000000; // ₹10,000.00
    const parts = allocateInstallments(total, 3);
    expect(parts).toHaveLength(3);
    expect(parts.reduce((s, v) => s + v, 0)).toBe(total);
  });

  it('formats Indian Rupee amounts in words', () => {
    expect(amountInWordsINR(rupeesToPaise(125000))).toBe('One Lakh Twenty Five Thousand Rupees Only');
    expect(amountInWordsINR(0)).toBe('Zero Rupees Only');
  });
});

describe('Indian Phone Validation & Normalization', () => {
  it('normalizes +91 and 0-prefixed mobile numbers', () => {
    expect(normalizeIndianPhone('+91 98765 43210')).toBe('9876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('9876543210');
    expect(isValidIndianPhone('+91 98765 43210')).toBe(true);
    expect(isValidIndianPhone('12345')).toBe(false);
  });
});

describe('CSV Injection Protection', () => {
  it('neutralizes leading formula characters', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+1234')).toBe("'+1234");
    expect(escapeCsvCell('Salem, TN')).toBe('"Salem, TN"');
  });
});

describe('Lead Scoring & Duplicate Detection', () => {
  it('scores hot leads above 75 and cold leads below 45', () => {
    const hot = calculateLeadScore(
      {
        phone: '9876543210',
        email: 'buyer@test.in',
        preferredCategory: 'Residential',
        preferredType: 'Villa',
        preferredLocations: ['Salem'],
        minBudgetPaise: rupeesToPaise(5000000),
        maxBudgetPaise: rupeesToPaise(8000000),
        purchaseTimeline: 'Immediate',
        financingNeeded: false,
        stage: 'Site visit completed',
      },
      { interactionCount: 4 }
    );
    expect(hot.total).toBeGreaterThanOrEqual(75);
    expect(hot.priority).toBe('Hot');

    const cold = calculateLeadScore({
      phone: '9876543210',
      purchaseTimeline: '6+ months',
      financingNeeded: true,
      loanReady: false,
      stage: 'New enquiry',
    });
    expect(cold.priority).toBe('Cold');
  });

  it('detects duplicate leads by normalized phone or email', () => {
    const existing = [
      { id: '1', normalizedPhone: '9876543210', email: 'a@b.com' },
    ] as Lead[];
    expect(detectDuplicateLeads({ phone: '+91 98765-43210' }, existing)).toHaveLength(1);
    expect(detectDuplicateLeads({ phone: '9111111111', email: 'A@B.COM' }, existing)).toHaveLength(1);
    expect(detectDuplicateLeads({ phone: '9111111111', email: 'x@y.com' }, existing)).toHaveLength(0);
  });
});

describe('Quotation, Commission, Campaign & Target Calculations', () => {
  it('calculates quotation totals with percentage discount and configurable tax', () => {
    const q = calculateQuotationTotals({
      pricingAreaSqft: 1000,
      ratePerSqftPaise: rupeesToPaise(5000), // ₹50,00,000
      discountType: 'Percentage',
      discountValue: 10, // ₹5,00,000
      parkingChargePaise: rupeesToPaise(100000),
      taxPct: 5, // 5% of ₹45,00,000 = ₹2,25,000
    });
    expect(q.basePricePaise).toBe(rupeesToPaise(5000000));
    expect(q.discountAmountPaise).toBe(rupeesToPaise(500000));
    expect(q.taxAmountPaise).toBe(rupeesToPaise(225000));
    expect(q.totalAmountPaise).toBe(rupeesToPaise(4825000));
  });

  it('calculates commissions and validates split percentage bounds', () => {
    expect(calculateCommissionPaise(rupeesToPaise(5000000), 2, 50)).toBe(rupeesToPaise(50000));
    expect(() => calculateCommissionPaise(rupeesToPaise(5000000), 2, 120)).toThrow();
  });

  it('handles zero denominators safely in campaign & target metrics', () => {
    const m = calculateCampaignMetrics({
      spendPaise: 0,
      attributedLeads: 0,
      qualifiedLeads: 0,
      confirmedBookings: 0,
      convertedLeads: 0,
      attributedRevenuePaise: 0,
    });
    expect(m.cplPaise).toBe(0);
    expect(m.roas).toBe(0);
    expect(calculateTargetAchievementPct(100, 0)).toBe(0);
    expect(calculateTargetAchievementPct(50, 100)).toBe(50);
  });

  it('computes weighted pipeline excluding lost/converted leads', () => {
    const leads = [
      { stage: 'Negotiation', estimatedDealValuePaise: rupeesToPaise(1000000), maxBudgetPaise: 0 },
      { stage: 'Lost', estimatedDealValuePaise: rupeesToPaise(5000000), maxBudgetPaise: 0 },
    ] as Lead[];
    const wp = calculateWeightedPipeline(leads);
    expect(wp.estimatedTotalPaise).toBe(rupeesToPaise(1000000));
    expect(wp.weightedTotalPaise).toBe(rupeesToPaise(750000));
  });
});

describe('Rule-based Property Matching', () => {
  it('ranks matching available properties highest', () => {
    const lead = {
      requirementType: 'Buy',
      preferredCategory: 'Residential',
      preferredType: 'Apartment',
      preferredLocations: ['Salem'],
      minBudgetPaise: rupeesToPaise(4000000),
      maxBudgetPaise: rupeesToPaise(6000000),
      bedrooms: 3,
      facingPreference: 'East',
    } as Lead;

    const props = [
      {
        id: 'p1',
        transactionType: 'sale',
        category: 'Residential',
        type: 'Apartment',
        city: 'Salem',
        areaName: 'Fairlands',
        district: 'Salem',
        askingPricePaise: rupeesToPaise(5000000),
        bedrooms: 3,
        facing: 'East',
        status: 'Available',
      },
      {
        id: 'p2',
        transactionType: 'rent',
        category: 'Commercial',
        type: 'Office space',
        city: 'Chennai',
        areaName: 'OMR',
        district: 'Chennai',
        askingPricePaise: rupeesToPaise(25000000),
        bedrooms: 0,
        facing: 'West',
        status: 'Available',
      },
    ] as Property[];

    const matches = matchPropertiesForLead(lead, props);
    expect(matches[0].property.id).toBe('p1');
    expect(matches[0].score).toBe(100);
    expect(matches[1].score).toBeLessThan(matches[0].score);
  });
});
