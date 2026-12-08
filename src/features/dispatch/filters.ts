import { clamp, oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { ATTEMPT_STATUSES, type AttemptPage, type AttemptStatus, type DispatchAttempt } from './types';

export const ATTEMPT_PAGE_SIZE = 25;
export const ATTEMPT_MAX_LIMIT = 100;

export interface DispatchFilters {
  rideId?: number;
  driverId?: number;
  status?: AttemptStatus;
}

export function parseDispatchFilters(params: ParamSource): DispatchFilters {
  return {
    rideId: positiveInt(params.get('rideId')),
    driverId: positiveInt(params.get('driverId')),
    status: oneOf(params.get('status'), ATTEMPT_STATUSES),
  };
}

export function dispatchFiltersToSearch(filters: DispatchFilters): string {
  return toSearch({ rideId: filters.rideId, driverId: filters.driverId, status: filters.status });
}

/** The query of GET /dispatch/attempts: set filters only, a bounded limit and the cursor of the next page. */
export function attemptsQuery(filters: DispatchFilters, cursor?: string | null, limit = ATTEMPT_PAGE_SIZE) {
  return {
    ...(filters.rideId ? { rideId: filters.rideId } : {}),
    ...(filters.driverId ? { driverId: filters.driverId } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    limit: clamp(Math.trunc(limit) || ATTEMPT_PAGE_SIZE, 1, ATTEMPT_MAX_LIMIT),
    ...(cursor ? { cursor } : {}),
  };
}

type Loose = Record<string, unknown> | null | undefined;

/**
 * Reads the list answer whatever envelope the backend settles on: a plain array
 * or { items, nextCursor }, with the cursor in the body or in meta. Without an
 * explicit cursor, a full page continues after its smallest id (newest first),
 * like the other cursor-paged lists of the API.
 */
export function readAttemptPage(data: unknown, meta: unknown, limit: number): AttemptPage {
  const body = (Array.isArray(data) ? null : data) as Loose;
  const rows = Array.isArray(data) ? data : Array.isArray(body?.items) ? (body.items as unknown[]) : [];
  const items = rows.filter((row): row is DispatchAttempt => typeof row === 'object' && row !== null && 'id' in row);

  const m = meta as Loose;
  const explicit = m?.nextCursor ?? body?.nextCursor;
  if (explicit !== undefined) {
    return { items, nextCursor: explicit === null || explicit === '' ? null : String(explicit) };
  }
  if (items.length > 0 && items.length >= limit) {
    return { items, nextCursor: String(Math.min(...items.map((item) => item.id))) };
  }
  return { items, nextCursor: null };
}

/** Attempts of a ride grouped by round, each round in offer order. */
export function groupByRound(attempts: DispatchAttempt[]): Array<{ round: number; attempts: DispatchAttempt[] }> {
  const rounds = new Map<number, DispatchAttempt[]>();
  for (const attempt of attempts) rounds.set(attempt.round, [...(rounds.get(attempt.round) ?? []), attempt]);
  return [...rounds.entries()]
    .sort(([a], [b]) => a - b)
    .map(([round, list]) => ({
      round,
      attempts: [...list].sort((a, b) => a.sequence - b.sequence || Date.parse(a.offeredAt) - Date.parse(b.offeredAt)),
    }));
}

/** Seconds from offer to answer, or null while it is open or the data is missing. */
export function responseSeconds(attempt: Pick<DispatchAttempt, 'offeredAt' | 'respondedAt'>): number | null {
  if (!attempt.respondedAt) return null;
  const seconds = (Date.parse(attempt.respondedAt) - Date.parse(attempt.offeredAt)) / 1000;
  return Number.isFinite(seconds) && seconds >= 0 ? Math.round(seconds) : null;
}

/** 95 -> "1 min 35 s". */
export function formatSeconds(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '—';
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const minutes = Math.floor(s / 60);
  const rest = s % 60;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}

/** 1250 -> "1.3 km", 400 -> "400 m". */
export function formatDistanceM(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return '—';
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}
