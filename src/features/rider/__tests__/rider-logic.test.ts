import { describe, expect, it } from 'vitest';
import type { RideView } from '@/features/trips/types';
import { aggregateRiderDashboard, filterOpsRides, opsStatusForFilter, paginationLabel } from '../logic';
import {
  appealSchema,
  bookingSchema,
  emergencyContactSchema,
  floodReportSchema,
  ratingSchema,
  reportProblemSchema,
  zodFieldErrors,
} from '../schemas';

function ride(overrides: Partial<RideView> = {}): RideView {
  return {
    id: 37,
    status: 'COMPLETED',
    vehicle_type: 'CAR',
    is_shared: false,
    seats_total: 3,
    seats_free: 2,
    driver_id: 5,
    vehicle_id: 9,
    cancel_reason: null,
    created_at: '2026-12-10T10:00:00.000Z',
    accepted_at: '2026-12-10T10:01:00.000Z',
    started_at: '2026-12-10T10:05:00.000Z',
    completed_at: '2026-12-10T10:31:00.000Z',
    cancelled_at: null,
    passengers: [
      {
        id: 1,
        rider_id: 3,
        status: 'DROPPED',
        seats: 1,
        origin: 'Gulshan 2',
        destination: 'Motijheel',
        distance_km: 8,
        fare_bdt: 260,
        ceiling_bdt: 357,
      },
    ],
    ...overrides,
  };
}

describe('rider Zod schemas', () => {
  it('validates booking and rejects same place and shared bike', () => {
    const base = {
      pickup: { label: 'Banani', lat: 23.794, lng: 90.4043 },
      dropoff: { label: 'Uttara', lat: 23.8728, lng: 90.3984 },
      distanceKm: 9,
      vehicleType: 'CAR' as const,
      rideOption: 'SHARED' as const,
    };
    expect(bookingSchema.safeParse(base).success).toBe(true);
    const same = bookingSchema.safeParse({ ...base, dropoff: base.pickup });
    expect(same.success).toBe(false);
    if (!same.success) expect(zodFieldErrors(same.error).dropoff).toMatch(/same place/i);
    expect(bookingSchema.safeParse({ ...base, vehicleType: 'BIKE' }).success).toBe(false);
  });

  it('validates flood, emergency contact, report, rating and appeal forms', () => {
    expect(floodReportSchema.safeParse({ road: 'Kemal Ataturk Avenue', waterLevel: 'KNEE_DEEP', lat: 23.79, lng: 90.41 }).success).toBe(true);
    expect(floodReportSchema.safeParse({ road: 'No', waterLevel: 'KNEE_DEEP', lat: 23.79, lng: 90.41 }).success).toBe(false);
    expect(emergencyContactSchema.safeParse({ name: 'Salma Jahan', phone: '+8801712345678' }).success).toBe(true);
    expect(emergencyContactSchema.safeParse({ name: 'Salma Jahan', phone: '01712345678' }).success).toBe(false);
    expect(reportProblemSchema.safeParse({ category: 'EXTRA_MONEY', rideId: 37 }).success).toBe(true);
    expect(reportProblemSchema.safeParse({ category: 'SOMETHING_ELSE', note: 'short' }).success).toBe(false);
    expect(ratingSchema.safeParse({ score: 5, chips: ['Safe driving'], comment: 'Good' }).success).toBe(true);
    expect(ratingSchema.safeParse({ score: 0, chips: [] }).success).toBe(false);
    expect(appealSchema.safeParse({ strikeId: 5, reason: 'Traffic made me late' }).success).toBe(true);
  });
});

describe('rider dashboard aggregation', () => {
  it('counts rides and completed spending by month from API rides only', () => {
    const stats = aggregateRiderDashboard(
      [
        ride(),
        ride({ id: 38, is_shared: true, created_at: '2026-11-05T10:00:00.000Z', completed_at: '2026-11-05T10:20:00.000Z' }),
        ride({ id: 39, status: 'CANCELLED', completed_at: null }),
      ],
      3,
      new Date('2026-12-29T00:00:00.000Z'),
    );
    expect(stats.totalRides).toBe(3);
    expect(stats.completedRides).toBe(2);
    expect(stats.sharedRides).toBe(1);
    expect(stats.totalSpending).toBe(520);
    expect(stats.averageFare).toBe(260);
    expect(stats.months.at(-1)).toMatchObject({ rides: 2, spending: 260 });
    expect(stats.months.at(-2)).toMatchObject({ rides: 1, spending: 260 });
  });
});

describe('ops rides filtering and pagination', () => {
  it('maps design filters to API statuses', () => {
    expect(opsStatusForFilter('LOOKING')).toBe('REQUESTED');
    expect(opsStatusForFilter('IN_PROGRESS')).toBe('IN_PROGRESS');
    expect(opsStatusForFilter('ALL')).toBeUndefined();
    expect(opsStatusForFilter('TODAY')).toBeUndefined();
  });

  it('searches loaded rides and filters today', () => {
    const rides = [ride(), ride({ id: 41, status: 'REQUESTED', created_at: '2026-12-29T08:00:00.000Z' })];
    expect(filterOpsRides(rides, 'ALL', 'motijheel')).toHaveLength(2);
    expect(filterOpsRides(rides, 'ALL', '41')).toHaveLength(1);
    expect(filterOpsRides(rides, 'TODAY', '', new Date('2026-12-29T12:00:00.000Z'))).toHaveLength(1);
  });

  it('formats the design pagination label', () => {
    expect(paginationLabel(1, 9, 412, 9)).toBe('1 to 9 of 412 rides');
    expect(paginationLabel(2, 9, 20, 9)).toBe('10 to 18 of 20 rides');
    expect(paginationLabel(1, 9, 0, 0)).toBe('0 of 0 rides');
  });
});
