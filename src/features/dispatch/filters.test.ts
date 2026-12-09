import { describe, expect, it } from 'vitest';
import {
  attemptsQuery,
  dispatchFiltersToSearch,
  formatDistanceM,
  formatSeconds,
  groupByRound,
  parseDispatchFilters,
  readAttemptPage,
  responseSeconds,
} from './filters';
import type { DispatchAttempt } from './types';

function attempt(id: number, patch: Partial<DispatchAttempt> = {}): DispatchAttempt {
  return {
    id,
    rideId: 8,
    driverId: 5,
    driverName: 'Driver',
    round: 1,
    sequence: 1,
    mode: 'SEQUENTIAL',
    status: 'OFFERED',
    distanceM: 800,
    etaSeconds: 240,
    offeredAt: '2026-12-08T10:00:00.000Z',
    expiresAt: '2026-12-08T10:00:15.000Z',
    respondedAt: null,
    ...patch,
  };
}

describe('parseDispatchFilters', () => {
  it('reads valid ids and status', () => {
    expect(parseDispatchFilters(new URLSearchParams('rideId=8&driverId=5&status=DECLINED'))).toEqual({
      rideId: 8,
      driverId: 5,
      status: 'DECLINED',
    });
  });

  it('ignores junk', () => {
    expect(parseDispatchFilters(new URLSearchParams('rideId=abc&driverId=0&status=NOPE'))).toEqual({
      rideId: undefined,
      driverId: undefined,
      status: undefined,
    });
    expect(parseDispatchFilters(new URLSearchParams('rideId=1;DROP&driverId=-1')).rideId).toBeUndefined();
  });

  it('round-trips through the URL', () => {
    const filters = { rideId: 8, driverId: undefined, status: 'EXPIRED' as const };
    const search = dispatchFiltersToSearch(filters);
    expect(search).toBe('?rideId=8&status=EXPIRED');
    expect(parseDispatchFilters(new URLSearchParams(search))).toMatchObject({ rideId: 8, status: 'EXPIRED' });
    expect(dispatchFiltersToSearch({})).toBe('');
  });
});

describe('attemptsQuery', () => {
  it('sends only set filters, the limit and the cursor', () => {
    expect(attemptsQuery({})).toEqual({ limit: 25 });
    expect(attemptsQuery({ rideId: 8, status: 'OFFERED' }, '120')).toEqual({ rideId: 8, status: 'OFFERED', limit: 25, cursor: '120' });
  });

  it('bounds the limit', () => {
    expect(attemptsQuery({}, null, 5000).limit).toBe(100);
    expect(attemptsQuery({}, null, -2).limit).toBe(1);
    expect(attemptsQuery({}, null, Number.NaN).limit).toBe(25);
  });
});

describe('readAttemptPage', () => {
  it('never invents a cursor: a full page without nextCursor is the end', () => {
    const page = readAttemptPage([attempt(30), attempt(28), attempt(29)], {});
    expect(page.items).toHaveLength(3);
    expect(page.nextCursor).toBeNull();
    expect(readAttemptPage({ items: [attempt(2)] }, undefined).nextCursor).toBeNull();
  });

  it('ends on a short page', () => {
    expect(readAttemptPage([attempt(3)], {}).nextCursor).toBeNull();
    expect(readAttemptPage([], {})).toEqual({ items: [], nextCursor: null });
  });

  it('prefers an explicit cursor from meta or the body, and null ends the list', () => {
    expect(readAttemptPage({ items: [attempt(5)] }, { nextCursor: 'abc' }).nextCursor).toBe('abc');
    expect(readAttemptPage({ items: [attempt(5)], nextCursor: null }, undefined).nextCursor).toBeNull();
  });

  it('survives unexpected shapes and drops rows that are not objects', () => {
    expect(readAttemptPage(null, undefined).items).toEqual([]);
    expect(readAttemptPage({ items: [attempt(1), 5, null, 'x'] }, {}).items).toHaveLength(1);
  });
});

describe('timeline helpers', () => {
  it('groups by round and orders by sequence', () => {
    const groups = groupByRound([
      attempt(3, { round: 2, sequence: 1 }),
      attempt(2, { round: 1, sequence: 2 }),
      attempt(1, { round: 1, sequence: 1 }),
    ]);
    expect(groups.map((g) => g.round)).toEqual([1, 2]);
    expect(groups[0].attempts.map((a) => a.id)).toEqual([1, 2]);
    expect(groupByRound([])).toEqual([]);
  });

  it('computes the response time', () => {
    expect(responseSeconds(attempt(1, { respondedAt: '2026-12-08T10:00:07.400Z' }))).toBe(7);
    expect(responseSeconds(attempt(1))).toBeNull();
    expect(responseSeconds(attempt(1, { respondedAt: '2026-12-08T09:00:00.000Z' }))).toBeNull();
    expect(responseSeconds(attempt(1, { respondedAt: 'nonsense' }))).toBeNull();
  });

  it('formats durations and distances', () => {
    expect(formatSeconds(0)).toBe('0 s');
    expect(formatSeconds(95)).toBe('1 min 35 s');
    expect(formatSeconds(120)).toBe('2 min');
    expect(formatSeconds(null)).toBe('—');
    expect(formatDistanceM(400)).toBe('400 m');
    expect(formatDistanceM(1250)).toBe('1.3 km');
    expect(formatDistanceM(undefined)).toBe('—');
  });
});
