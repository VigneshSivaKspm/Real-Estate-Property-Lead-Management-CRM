import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

export function formatDate(value?: string, fmt = 'dd MMM yyyy'): string {
  if (!value) return '—';
  const date = parseISO(value);
  if (!isValid(date)) {
    const fallback = new Date(value);
    return isValid(fallback) ? format(fallback, fmt) : '—';
  }
  return format(date, fmt);
}

export function formatDateTime(value?: string): string {
  return formatDate(value, 'dd MMM yyyy, hh:mm a');
}

export function formatRelative(value?: string): string {
  if (!value) return '—';
  const date = parseISO(value);
  const valid = isValid(date) ? date : new Date(value);
  if (!isValid(valid)) return '—';
  return formatDistanceToNow(valid, { addSuffix: true });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function normalizeIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(-10);
}

export function isValidIndianPhone(phone: string): boolean {
  const normalized = normalizeIndianPhone(phone);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function daysBetween(startISO: string, endISO: string): number {
  const s = new Date(startISO).setHours(0, 0, 0, 0);
  const e = new Date(endISO).setHours(0, 0, 0, 0);
  return Math.round((e - s) / 86400000);
}
