import { describe, expect, it } from 'vitest';
import { recentTrips } from './recent';
import type { Passenger, Ride } from './types';

const seat = (over: Partial<Passenger>): Passenger => ({
  id: 1,
  rider_id: 3,
  status: 'DROPPED',
  seats: 1,
  rider_first_name: 'Nusrat',
  origin: 'Banani',
  destination: 'Gulshan 1',
  fare_bdt: 80,
  dropped_at: '2026-12-28T10:00:00Z',
  ...over,
});

const ride = (...passengers: Passenger[]) => ({ passengers }) as Ride;

describe('recent trips', () => {
  it('are the drop-offs, newest first, and no more than asked for', () => {
    const rides = [
      ride(
        seat({ id: 1, dropped_at: '2026-12-28T10:00:00Z' }),
        seat({ id: 2, dropped_at: '2026-12-28T10:20:00Z' }),
        seat({ id: 3, status: 'CANCELLED', dropped_at: null }),
      ),
      ride(seat({ id: 4, dropped_at: '2026-12-27T10:00:00Z' })),
    ];
    expect(recentTrips(rides, 5).map((trip) => trip.id)).toEqual([2, 1, 4]);
    expect(recentTrips(rides, 1).map((trip) => trip.id)).toEqual([2]);
  });

  it('say where the trip went and how it was paid', () => {
    const payment = {
      cash_bdt: 30,
      bkash_bdt: 0,
      credit_used_bdt: 50,
      fees_bdt: 0,
    };
    expect(recentTrips([ride(seat({ payment }))], 1)[0]).toMatchObject({
      title: 'Banani to Gulshan 1',
      paidBy: 'Cash + Credit',
    });
    expect(recentTrips([ride(seat({ origin: null }))], 1)[0]).toMatchObject({
      title: 'Trip with Nusrat',
      paidBy: null,
    });
  });
});
