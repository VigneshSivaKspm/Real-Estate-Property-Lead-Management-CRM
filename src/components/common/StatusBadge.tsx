import { cn } from '@/utils/cn';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent';

const STATUS_VARIANT_MAP: Record<string, BadgeVariant> = {
  // Success
  Available: 'success',
  Completed: 'success',
  Confirmed: 'success',
  Converted: 'success',
  Paid: 'success',
  Approved: 'success',
  Registered: 'success',
  Active: 'success',
  Accepted: 'success',
  Clear: 'success',
  'Verified in demo': 'success',
  'Ready for possession': 'success',
  'Ready to move': 'success',
  'Recorded as refunded': 'success',
  // Warning
  Reserved: 'warning',
  Pending: 'warning',
  'Pending approval': 'warning',
  'Pending verification': 'warning',
  'Partially paid': 'warning',
  'Under negotiation': 'warning',
  'Under review': 'warning',
  'On hold': 'warning',
  'Expiring soon': 'warning',
  'Renewal pending': 'warning',
  'Agreement pending': 'warning',
  'Registration pending': 'warning',
  'Documents pending': 'warning',
  'In progress': 'warning',
  'Booking pending': 'warning',
  'Due': 'warning',
  Warm: 'warning',
  Scheduled: 'info',
  Rescheduled: 'warning',
  Eligible: 'warning',
  'Under development': 'warning',
  'Pre-launch': 'info',
  Launched: 'info',
  // Info
  Booked: 'info',
  Issued: 'info',
  Contacted: 'info',
  Qualified: 'info',
  'Property suggested': 'info',
  'Site visit scheduled': 'info',
  'Site visit completed': 'info',
  Negotiation: 'accent',
  'New enquiry': 'info',
  'Agreement completed': 'info',
  Upcoming: 'info',
  Planned: 'info',
  Requested: 'info',
  'Estimated': 'info',
  // Danger
  Overdue: 'danger',
  Cancelled: 'danger',
  Cancellation: 'danger',
  'Cancellation requested': 'danger',
  Rejected: 'danger',
  Lost: 'danger',
  Expired: 'danger',
  Failed: 'danger',
  Reversed: 'danger',
  Terminated: 'danger',
  'No-show': 'danger',
  Hot: 'danger',
  // Neutral
  Sold: 'neutral',
  Rented: 'neutral',
  Draft: 'neutral',
  Inactive: 'neutral',
  Archived: 'neutral',
  Cold: 'neutral',
  Paused: 'neutral',
  'Not started': 'neutral',
};

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-[var(--success-soft)] text-[var(--success)] border-[color-mix(in_srgb,var(--success)_25%,transparent)]',
  warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[color-mix(in_srgb,var(--warning)_25%,transparent)]',
  danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[color-mix(in_srgb,var(--danger)_25%,transparent)]',
  info: 'bg-[var(--info-soft)] text-[var(--info)] border-[color-mix(in_srgb,var(--info)_25%,transparent)]',
  accent: 'bg-[var(--accent-soft)] text-[#8a6a32] dark:text-[var(--accent)] border-[color-mix(in_srgb,var(--accent)_35%,transparent)]',
  neutral: 'bg-[var(--surface-muted)] text-[var(--text-secondary)] border-[var(--border)]',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-[var(--success)]',
  warning: 'bg-[var(--warning)]',
  danger: 'bg-[var(--danger)]',
  info: 'bg-[var(--info)]',
  accent: 'bg-[var(--accent)]',
  neutral: 'bg-[var(--text-secondary)]',
};

export function StatusBadge({
  status,
  variant,
  className,
}: {
  status: string;
  variant?: BadgeVariant;
  className?: string;
}) {
  const resolved = variant ?? STATUS_VARIANT_MAP[status] ?? 'neutral';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        VARIANT_CLASSES[resolved],
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', DOT_CLASSES[resolved])} />
      {status}
    </span>
  );
}
