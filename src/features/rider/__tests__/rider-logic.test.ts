import { describe, expect, it } from 'vitest';
import { makeFinished, makeRequest, makeRide, makeSeat } from '@/features/trips/__tests__/make-ride';
import type { PassengerView, RideView } from '@/features/trips/types';
import { aggregateRiderDashboard, axisTop, destinationOf, originOf, placeIdeas, rideHeadline, ridePart, shortLabel } from '../logic';

const at = (status: RideView['status'], seat: Partial<PassengerView> = {}, ride: Partial<RideView> = {}) => {
  const made = makeRide({ status, seat, ...ride });
  return [made, made.passengers[0]] as const;
};

describe('the names of places', () => {
  it('makes a long name short enough for a headline', () => {
    expect(shortLabel('Gulshan 2 Circle')).toBe('Gulshan 2');
    expect(shortLabel('Uttara, Sector 7, Dhaka')).toBe('Uttara');
    expect(shortLabel('Airport (HSIA)')).toBe('Airport');
    expect(shortLabel('Circle')).toBe('Circle');
    // Half of the coordinates is no place.
    expect(shortLabel('23.7937, 90.4066')).toBe('23.7937, 90.4066');
    expect(shortLabel('Pin (23.7937, 90.4066)')).toBe('Map pin');
  });

  it('shows the coordinates of a booking without names', () => {
    const seat = makeSeat({ origin: null, destination: null });
    expect(originOf(seat)).toBe('23.7551, 90.3745');
    expect(destinationOf(seat)).toBe('23.7806, 90.4163');
    expect(originOf(undefined)).toBe('the pickup');
  });
});

describe('places to go to', () => {
  it('starts with where the rider went before, each place once', () => {
    const rides = [
      makeFinished({ id: 3, created_at: '2026-12-20T10:00:00.000Z' }),
      makeFinished({ id: 2, created_at: '2026-12-10T10:00:00.000Z' }),
      makeFinished({ id: 1, created_at: '2026-12-01T10:00:00.000Z', seat: { destination: 'New Market' } }),
    ];
    const ideas = placeIdeas(rides, 3);
    expect(ideas.map(({ place, lastTripAt }) => [place.label, lastTripAt])).toEqual([
      ['Gulshan 1 Circle', '2026-12-20T10:00:00.000Z'],
      ['New Market', '2026-12-01T10:00:00.000Z'],
      ['Airport (HSIA)', null],
    ]);
    expect(ideas[0].place).toMatchObject({ lat: 23.7806, lng: 90.4163 });
  });

  it("never offers a co-rider's place", () => {
    const shared = makeFinished({ is_shared: true, passengers: [makeSeat({ rider_id: 4, destination: 'A private home' })] });
    expect(placeIdeas([shared], 3).every(({ lastTripAt }) => lastTripAt === null)).toBe(true);
  });
});

describe('where a ride stands', () => {
  it('goes from the search to the trip', () => {
    expect(ridePart(...at('REQUESTED'))).toBe('SEARCH');
    expect(ridePart(...at('OFFERING'))).toBe('SEARCH');
    expect(ridePart(...at('ACCEPTED'))).toBe('COMING');
    expect(ridePart(...at('ARRIVED'))).toBe('HERE');
    expect(ridePart(...at('IN_PROGRESS', { status: 'PICKED_UP' }))).toBe('TRIP');
    expect(ridePart(...at('AWAITING_HANDOVER', { status: 'PICKED_UP' }))).toBe('HANDOVER');
  });

  it('follows the own seat on a shared ride, not the vehicle', () => {
    // Someone else is in the vehicle already, and it is on its way to this rider.
    expect(ridePart(...at('IN_PROGRESS', { status: 'CONFIRMED' }, { is_shared: true }))).toBe('COMING');
    // The driver has reached the first pickup, which is not this one.
    expect(ridePart(...at('ARRIVED', {}, { is_shared: true }))).toBe('COMING');
    expect(ridePart(...at('IN_PROGRESS', { arrived_at: '2026-12-02T09:50:00.000Z' }, { is_shared: true }))).toBe('HERE');
  });

  it('says it in one line', () => {
    const request = makeRequest();
    expect(rideHeadline(request, request.passengers[0])).toBe('Finding you a driver');
    expect(rideHeadline(...at('ACCEPTED'))).toBe('Karim is on the way');
    expect(rideHeadline(...at('ARRIVED'))).toBe('Karim is here');
    expect(rideHeadline(...at('IN_PROGRESS', { status: 'PICKED_UP' }))).toBe('On the way to Gulshan 1');
    expect(rideHeadline(...at('AWAITING_HANDOVER', { status: 'PICKED_UP' }))).toBe('Finding you another driver');
  });
});

describe('the numbers of the dashboard', () => {
  const now = Date.parse('2026-12-29T00:00:00.000Z');
  const ride = (id: number, overrides: Partial<RideView> = {}) => makeFinished({ id, ...overrides, seat: { fare_bdt: 260 } });

  it('counts rides and spending by month', () => {
    const stats = aggregateRiderDashboard(
      [
        ride(37),
        ride(38, { is_shared: true, created_at: '2026-11-05T10:00:00.000Z', completed_at: '2026-11-05T10:20:00.000Z' }),
        makeRide({ id: 39, status: 'CANCELLED', cancelled_at: '2026-12-02T09:45:00.000Z', seat: { status: 'CANCELLED', fare_bdt: 260 } }),
      ],
      3,
      now,
    );
    expect(stats).toMatchObject({ totalRides: 3, completedRides: 2, sharedRides: 1, totalSpending: 520, averageFare: 260 });
    expect(stats.months.map(({ key }) => key)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    expect(stats.months.at(-1)).toEqual({ key: '2026-12', label: 'Dec 2026', short: 'Dec', rides: 2, spending: 260 });
    expect(stats.months.at(-2)).toMatchObject({ rides: 1, spending: 260 });
  });

  it('counts only what this rider pays on a shared ride', () => {
    const shared = makeFinished({
      is_shared: true,
      passengers: [makeSeat({ id: 13, rider_id: 4, status: 'DROPPED', fare_bdt: 999 }), makeSeat({ status: 'DROPPED', fare_bdt: 100 })],
    });
    expect(aggregateRiderDashboard([shared], 3, now).totalSpending).toBe(100);
  });

  it('does not count a seat that this rider gave back, though the ride was finished', () => {
    const left = makeFinished({ is_shared: true, seat: { status: 'NO_SHOW' } });
    expect(aggregateRiderDashboard([left], 3, now)).toMatchObject({ totalRides: 1, completedRides: 0, totalSpending: 0, averageFare: 0 });
  });

  it('uses the months of Dhaka', () => {
    // 1 January, 00:30 in Dhaka.
    const newYear = Date.parse('2026-12-31T18:30:00.000Z');
    expect(aggregateRiderDashboard([], 3, newYear, 1).months).toEqual([{ key: '2027-01', label: 'Jan 2027', short: 'Jan', rides: 0, spending: 0 }]);
  });

  it('ends the axis of a chart at a round number', () => {
    expect([0, 1, 2, 3, 5, 7, 10, 11, 45, 380, 1000, 1001].map(axisTop)).toEqual([2, 2, 2, 4, 6, 10, 10, 20, 60, 400, 1000, 2000]);
  });
});
