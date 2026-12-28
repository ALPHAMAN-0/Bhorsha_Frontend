import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { humanize } from '@/lib/format';

export type Tone = 'gray' | 'green' | 'amber' | 'red' | 'blue' | 'violet' | 'teal';

const TONES: Record<Tone, string> = {
  gray: 'bg-line text-ink-soft',
  green: 'bg-good-pale text-good',
  amber: 'bg-warn-pale text-warn',
  red: 'bg-danger-pale text-danger',
  blue: 'bg-info-pale text-info',
  // The design has no violet: it shows "In progress" and "Women only" in the brand colour.
  violet: 'bg-brand-pale text-brand-dark',
  teal: 'bg-brand-pale text-brand-dark',
};

/** A round label with a dot in front, or with an icon of its own in place of the dot. */
export function Badge({ tone = 'gray', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 align-middle text-xs font-semibold tracking-normal whitespace-nowrap normal-case',
        'before:size-1.5 before:shrink-0 before:rounded-full before:bg-current has-[svg]:before:hidden',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * One colour per backend status word, so the same status looks the same everywhere: blue waits,
 * teal is going on, green ended well, amber needs a look, red is a problem, gray is over.
 */
const STATUS_TONE: Record<string, Tone> = {
  // rides and seats
  REQUESTED: 'blue',
  OFFERING: 'blue',
  ACCEPTED: 'teal',
  ARRIVED: 'teal',
  IN_PROGRESS: 'teal',
  AWAITING_HANDOVER: 'amber',
  COMPLETED: 'green',
  CANCELLED: 'gray',
  CONFIRMED: 'blue',
  PICKED_UP: 'teal',
  DROPPED: 'green',
  NO_SHOW: 'red',
  // sharing
  PENDING: 'amber',
  DECLINED: 'gray',
  EXPIRED: 'gray',
  OPEN: 'blue',
  WITHDRAWN: 'gray',
  // drivers and users
  VERIFIED: 'green',
  REJECTED: 'red',
  ONLINE: 'green',
  OFFLINE: 'gray',
  SUSPENDED: 'amber',
  DEACTIVATED: 'gray',
  // trust
  UNDER_REVIEW: 'amber',
  UPHELD: 'red',
  DISMISSED: 'gray',
  ACTIVE: 'red',
  OVERTURNED: 'green',
  REVOKED: 'gray',
  SENT: 'green',
  // payments and refunds
  SUCCEEDED: 'green',
  FAILED: 'red',
  REFUNDED: 'blue',
};

/** `label` replaces the status word where another one reads better ("Paid" for SUCCEEDED). */
export function StatusBadge({ status, tone, label }: { status: string; tone?: Tone; label?: string }) {
  return <Badge tone={tone ?? STATUS_TONE[status] ?? 'gray'}>{label ?? humanize(status)}</Badge>;
}
