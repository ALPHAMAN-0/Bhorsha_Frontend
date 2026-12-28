import { riderName } from './rides';
import type { Passenger, Ride } from './types';

/** One rider brought to where they were going. */
export interface RecentTrip {
  /** The seat's id. */
  id: number;
  title: string;
  droppedAt: string;
  fareTk: number;
  paidBy: string | null;
}

/** The newest drop-offs of these rides, one for each rider. */
export function recentTrips(rides: Ride[], count: number): RecentTrip[] {
  return rides
    .flatMap((ride) => ride.passengers)
    .flatMap((seat) =>
      seat.status === 'DROPPED' &&
      seat.dropped_at &&
      seat.fare_bdt !== undefined
        ? [
            {
              id: seat.id,
              title: tripTitle(seat),
              droppedAt: seat.dropped_at,
              fareTk: seat.fare_bdt,
              paidBy: paidByWords(seat.payment),
            },
          ]
        : [],
    )
    .sort((a, b) => Date.parse(b.droppedAt) - Date.parse(a.droppedAt))
    .slice(0, count);
}

/** "Banani to Gulshan 1", or the rider when a place has no name. */
function tripTitle(seat: Passenger): string {
  return seat.origin && seat.destination
    ? `${seat.origin} to ${seat.destination}`
    : `Trip with ${riderName(seat)}`;
}

function paidByWords(payment: Passenger['payment']): string | null {
  if (!payment) {
    return null;
  }
  const ways = [
    payment.cash_bdt > 0 && 'Cash',
    payment.bkash_bdt > 0 && 'bKash',
    payment.credit_used_bdt > 0 && 'Credit',
  ].filter(Boolean);
  return ways.length > 0 ? ways.join(' + ') : null;
}
