import { describe, expect, it } from 'vitest';
import type { SupportCase } from '@/features/cases/types';
import type { OpsLiveSnapshot } from '@/features/realtime/types';
import { appealsWaiting, casesFor, driversNow, greeting, openCases, ridesNow } from './dashboard';

const NOW = Date.parse('2026-12-24T10:00:00Z');
const hoursAgo = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
const oneCase = (id: number, over: Partial<SupportCase> = {}) => ({ id, status: 'OPEN', assigned_to: null, created_at: hoursAgo(id), ...over }) as SupportCase;
const live = (rides: boolean[], drivers: Array<number | null>) =>
  ({ rides: rides.map((isShared) => ({ isShared })), drivers: drivers.map((rideId) => ({ rideId })) }) as OpsLiveSnapshot;

describe('the numbers of the dashboard', () => {
  it('rides, and how many are shared', () => {
    expect(ridesNow(live([true, false, true], []))).toEqual({ value: '3', note: '2 are shared' });
    expect(ridesNow(live([true], [])).note).toBe('1 is shared');
    expect(ridesNow(live([], []))).toEqual({ value: '0', note: 'None are shared' });
  });

  it('drivers: only an Admin may know how many are verified', () => {
    expect(driversNow(live([], [7, null, null]), 91)).toEqual({ value: '3', note: 'of 91 verified' });
    expect(driversNow(live([], [7, null, null])).note).toBe('2 are free');
  });

  it('open cases, without those under review', () => {
    const cases = [oneCase(1), oneCase(23), oneCase(25), oneCase(30, { status: 'UNDER_REVIEW' })];
    expect(openCases(cases, NOW)).toEqual({ value: '3', note: '1 older than a day' });
    expect(openCases([], NOW)).toEqual({ value: '0', note: 'None older than a day' });
  });

  it('says so when the API has cut the list: the old ones are the missing ones', () => {
    expect(openCases(Array.from({ length: 100 }, (_, i) => oneCase(i)), NOW)).toEqual({ value: '100+', note: 'Older ones are not counted' });
  });

  it('warns about an appeal that waits for more than 72 hours', () => {
    const appeal = (hours: number) => ({ created_at: hoursAgo(hours) }) as Parameters<typeof appealsWaiting>[0][number];
    expect(appealsWaiting([appeal(71)], NOW)).toEqual({ value: '1', note: 'Decide within 72 h', late: false });
    expect(appealsWaiting([appeal(71), appeal(73)], NOW)).toEqual({ value: '2', note: '1 waiting longer than 72 h', late: true });
  });
});

describe('the cases for this officer', () => {
  it('are their own and those of nobody, the newest first', () => {
    const cases = [oneCase(5), oneCase(3, { assigned_to: 2 }), oneCase(4, { assigned_to: 10 }), oneCase(1)];
    expect(casesFor(2, cases).map(({ id }) => id)).toEqual([1, 3, 5]);
  });
});

describe('greeting', () => {
  it('goes by the clock of Dhaka', () => {
    const at = (time: string) => greeting(Date.parse(`2026-12-24T${time}:00+06:00`));
    expect([at('04:59'), at('05:00'), at('11:59'), at('12:00'), at('16:59'), at('17:00')]).toEqual([
      'Good evening',
      'Good morning',
      'Good morning',
      'Good afternoon',
      'Good afternoon',
      'Good evening',
    ]);
  });
});
