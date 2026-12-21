import { AREA_TO_SQFT, AREA_UNIT_LABELS } from '@/config/constants';
import type { AreaUnit } from '@/types/models';

export function toSqft(value: number, unit: AreaUnit, groundToSqft = 2400): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  const factor = unit === 'ground' ? groundToSqft : AREA_TO_SQFT[unit];
  return Math.round(value * factor * 100) / 100;
}

export function fromSqft(sqft: number, unit: AreaUnit, groundToSqft = 2400): number {
  if (!Number.isFinite(sqft) || sqft < 0) return 0;
  const factor = unit === 'ground' ? groundToSqft : AREA_TO_SQFT[unit];
  return Math.round((sqft / factor) * 100) / 100;
}

export function formatArea(sqft: number, unit: AreaUnit = 'sqft', groundToSqft = 2400): string {
  const converted = fromSqft(sqft, unit, groundToSqft);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: unit === 'sqft' ? 0 : 2,
  }).format(converted);
  return `${formatted} ${AREA_UNIT_LABELS[unit]}`;
}

export function calcPricePerSqftPaise(pricePaise: number, areaSqft: number): number {
  if (!areaSqft || areaSqft <= 0 || !Number.isFinite(pricePaise)) return 0;
  return Math.round(pricePaise / areaSqft);
}
