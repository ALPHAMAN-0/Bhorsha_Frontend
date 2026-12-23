import { DAY_MS } from '@/features/ops/dates';
import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { APPEAL_STATUSES, type AppealStatus, type AppealWithStrike, type Strike, STRIKE_STATUSES, type StrikeStatus } from './types';

export interface StrikeFilters {
  userId?: number;
  status?: StrikeStatus;
}

export const parseStrikeFilters = (params: ParamSource): StrikeFilters => ({
  userId: positiveInt(params.get('userId')),
  status: oneOf(params.get('status'), STRIKE_STATUSES),
});
export const strikeFiltersToSearch = (filters: StrikeFilters): string => toSearch({ userId: filters.userId, status: filters.status });

/** The waiting appeals are the work to do, so they are the default and "ALL" is spelled out. */
export interface AppealFilters {
  status: AppealStatus | 'ALL';
}

export const parseAppealFilters = (params: ParamSource): AppealFilters => ({
  status: oneOf(params.get('status'), [...APPEAL_STATUSES, 'ALL'] as const) ?? 'PENDING',
});
export const appealFiltersToSearch = ({ status }: AppealFilters): string => toSearch({ status: status === 'PENDING' ? undefined : status });

/** ACTIVE in the database, but its time is over: it no longer counts and cannot be edited. */
export function strikeState(strike: Pick<Strike, 'status' | 'expires_at'>, now = Date.now()): StrikeStatus | 'EXPIRED' {
  return strike.status === 'ACTIVE' && Date.parse(strike.expires_at) <= now ? 'EXPIRED' : strike.status;
}

/** A strike counts for at most 90 days from its issue (ADR-018). */
export const latestExpiry = (issuedAt: string): number => Date.parse(issuedAt) + 90 * DAY_MS;

/** The end of a Dhaka day as a strike's expiry, never past the 90 days. */
export function expiryFromDay(day: string, issuedAt: string): string {
  return new Date(Math.min(Date.parse(`${day}T23:59:59+06:00`), latestExpiry(issuedAt))).toISOString();
}

/** Why this officer cannot decide the appeal, or null. The API refuses the same people. */
export function appealBlock(appeal: Pick<AppealWithStrike, 'strike'>, myId: number | undefined): string | null {
  if (appeal.strike.issued_by === myId) return 'You issued this strike, so another officer must decide.';
  if (appeal.strike.user_id === myId) return 'The strike is against you, so another officer must decide.';
  return null;
}
