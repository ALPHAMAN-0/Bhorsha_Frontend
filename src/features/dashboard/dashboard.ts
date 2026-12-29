import { CASE_MAX_LIMIT } from '@/features/cases/filters';
import type { Appeal, SupportCase } from '@/features/cases/types';
import { DAY_MS } from '@/features/ops/dates';
import { LIVE_MAX } from '@/features/realtime/reads';
import type { OpsLiveSnapshot } from '@/features/realtime/types';

/** One number of the dashboard, with the line below it. */
export interface Stat {
  value: string;
  note: string;
  /** Someone has waited longer than they should. */
  late?: boolean;
}

/** An appeal must be decided within this time. */
export const APPEAL_MS = 3 * DAY_MS;

/** The API cuts its lists, so a full one means "this many, or more". */
const upTo = (max: number, count: number) => (count >= max ? `${max}+` : String(count));

export function ridesNow({ rides }: OpsLiveSnapshot): Stat {
  const shared = rides.filter(({ isShared }) => isShared).length;
  return { value: upTo(LIVE_MAX, rides.length), note: `${shared || 'None'} ${shared === 1 ? 'is' : 'are'} shared` };
}

/** `verified` is known to an Admin only. The API sets a driver offline 2 minutes after the last position. */
export function driversNow({ drivers }: OpsLiveSnapshot, verified?: number): Stat {
  const free = drivers.filter(({ rideId }) => rideId === null).length;
  const note = verified === undefined ? `${free || 'None'} ${free === 1 ? 'is' : 'are'} free` : `of ${verified} verified`;
  return { value: upTo(LIVE_MAX, drivers.length), note };
}

const olderThan = (items: Array<{ created_at: string }>, ms: number, now: number) => items.filter(({ created_at }) => now - Date.parse(created_at) > ms).length;

export function openCases(cases: SupportCase[], now: number): Stat {
  const open = cases.filter(({ status }) => status === 'OPEN');
  const value = upTo(CASE_MAX_LIMIT, open.length);
  // The list has the newest cases, so the old ones are the ones that are missing.
  if (open.length >= CASE_MAX_LIMIT) return { value, note: 'Older ones are not counted' };
  const old = olderThan(open, DAY_MS, now);
  return { value, note: old === 0 ? 'None older than a day' : `${old} older than a day` };
}

export function appealsWaiting(appeals: Appeal[], now: number): Stat {
  const late = olderThan(appeals, APPEAL_MS, now);
  return { value: upTo(CASE_MAX_LIMIT, appeals.length), note: late === 0 ? 'Decide within 72 h' : `${late} waiting longer than 72 h`, late: late > 0 };
}

/** What this officer can work on: their own cases and those that nobody has taken. Newest first. */
export const casesFor = (userId: number, cases: SupportCase[]): SupportCase[] =>
  cases.filter(({ assigned_to }) => assigned_to === null || assigned_to === userId).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

/** By the clock of Dhaka, which is 6 hours ahead of UTC all year. */
export function greeting(now: number): string {
  const hour = new Date(now + DAY_MS / 4).getUTCHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  return hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
}
