import { describe, expect, it } from 'vitest';
import { busiest, timesOfDay } from './busy';
import type { Ride } from './types';

const ride = (created_at: string, status = 'COMPLETED') =>
  ({ id: 1, status, created_at, passengers: [] }) as unknown as Ride;

describe('the times of day when rides come', () => {
  it('counts a ride in the four Dhaka hours it was asked for', () => {
    // 11:59 and 12:00 UTC are 5:59 pm and 6 pm in Dhaka; 18:00 UTC is midnight.
    const times = timesOfDay([
      ride('2026-12-28T11:59:00Z'),
      ride('2026-12-28T12:00:00Z'),
      ride('2026-12-28T14:00:00Z'),
      ride('2026-12-28T18:00:00Z'),
    ]);
    expect(times.map((time) => time.rides)).toEqual([1, 0, 0, 0, 2, 1]);
    expect(times[4]).toMatchObject({ label: '4 pm', words: '4 pm to 8 pm' });
    expect(times[5].words).toBe('8 pm to 12 am');
  });

  it('leaves out rides that were not finished or are older than the period', () => {
    const times = timesOfDay(
      [
        ride('2026-12-28T12:00:00Z', 'CANCELLED'),
        ride('2026-12-20T12:00:00Z'),
        ride('2026-12-28T03:00:00Z'),
      ],
      '2026-12-27T18:00:00Z',
    );
    expect(times.map((time) => time.rides)).toEqual([0, 0, 1, 0, 0, 0]);
  });

  it('finds the busiest time, the earlier one when two are equal', () => {
    const times = timesOfDay([
      ride('2026-12-28T03:00:00Z'),
      ride('2026-12-28T12:00:00Z'),
    ]);
    expect(busiest(times)).toBe(2);
  });
});
