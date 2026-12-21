/**
 * Monetary utilities using integer paise to avoid floating-point drift.
 * 1 INR = 100 paise.
 */

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return paise / 100;
}

export function addPaise(...values: number[]): number {
  return values.reduce((sum, v) => sum + Math.round(Number.isFinite(v) ? v : 0), 0);
}

export function subtractPaise(a: number, b: number): number {
  return Math.round((Number.isFinite(a) ? a : 0) - (Number.isFinite(b) ? b : 0));
}

export function percentOfPaise(amountPaise: number, pct: number): number {
  if (!Number.isFinite(amountPaise) || !Number.isFinite(pct)) return 0;
  return Math.round((amountPaise * pct) / 100);
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrExactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(paise: number, showDecimals = false): string {
  const rupees = paiseToRupees(paise);
  return showDecimals ? inrExactFormatter.format(rupees) : inrFormatter.format(rupees);
}

export function formatINRCompact(paise: number): string {
  const rupees = Math.abs(paiseToRupees(paise));
  const sign = paise < 0 ? '-' : '';
  if (rupees >= 10000000) {
    return `${sign}₹${(rupees / 10000000).toFixed(rupees >= 100000000 ? 1 : 2)} Cr`;
  }
  if (rupees >= 100000) {
    return `${sign}₹${(rupees / 100000).toFixed(rupees >= 1000000 ? 1 : 2)} L`;
  }
  if (rupees >= 1000) {
    return `${sign}₹${(rupees / 1000).toFixed(1)} K`;
  }
  return `${sign}₹${Math.round(rupees)}`;
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ''}`;
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h === 0) return twoDigitsToWords(rem);
  return `${ONES[h]} Hundred${rem ? ` ${twoDigitsToWords(rem)}` : ''}`;
}

export function amountInWordsINR(paise: number): string {
  const totalRupees = Math.round(Math.abs(paiseToRupees(paise)));
  if (totalRupees === 0) return 'Zero Rupees Only';

  const crore = Math.floor(totalRupees / 10000000);
  const lakh = Math.floor((totalRupees % 10000000) / 100000);
  const thousand = Math.floor((totalRupees % 100000) / 1000);
  const rest = totalRupees % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigitsToWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest) parts.push(threeDigitsToWords(rest));

  const prefix = paise < 0 ? 'Minus ' : '';
  return `${prefix}${parts.join(' ')} Rupees Only`;
}

export function allocateInstallments(
  totalPaise: number,
  count: number
): number[] {
  if (count <= 0) return [];
  const base = Math.floor(totalPaise / count);
  const remainder = totalPaise - base * count;
  return Array.from({ length: count }, (_, idx) =>
    idx === count - 1 ? base + remainder : base
  );
}
