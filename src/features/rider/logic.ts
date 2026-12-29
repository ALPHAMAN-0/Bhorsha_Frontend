import { dhakaDay } from '@/features/ops/dates';
import { driverName, mySeat, type PassengerView, type RideView } from '@/features/trips/types';
import { formatPoint } from '@/lib/format';
import { DHAKA_PLACES, type Place } from '@/lib/geo';

/**
 * "Gulshan 2 Circle" -> "Gulshan 2", "Uttara, Sector 7" -> "Uttara", "Airport (HSIA)" -> "Airport".
 * A pin without an address is "Map pin". Coordinates stay whole: half of them is no place.
 */
export function shortLabel(label: string): string {
  if (/^-?\d+\.\d+, /.test(label)) return label;
  if (label.startsWith('Pin (')) return 'Map pin';
  const short = label
    .split(',')[0]
    .replace(/\s*\(.*$/, '')
    .replace(/\s+Circle$/i, '')
    .trim();
  return short || label;
}

/** The names of the two ends of a seat, or their coordinates when the booking had no name. */
export const originOf = (seat: PassengerView | undefined): string => seat?.origin || (seat?.pickup ? formatPoint(seat.pickup) : 'the pickup');
export const destinationOf = (seat: PassengerView | undefined): string => seat?.destination || (seat?.drop ? formatPoint(seat.drop) : 'the drop-off');

export interface PlaceIdea {
  place: Place;
  /** When this rider last went there. Null for a place that is only well known. */
  lastTripAt: string | null;
}

/** Well-known places, for a rider who has not been to many yet. */
const KNOWN = ['Airport (HSIA)', 'Gulshan 1', 'Motijheel', 'Dhanmondi 27', 'Uttara Sector 7'];

/** Where a rider may want to go: where they went before, newest first, then well-known places. */
export function placeIdeas(rides: RideView[], viewerId: number | undefined, max = 3): PlaceIdea[] {
  const ideas = new Map<string, PlaceIdea>();
  for (const ride of rides) {
    const seat = ride.passengers.find(({ rider_id }) => rider_id === viewerId);
    if (seat?.drop && seat.destination && !ideas.has(seat.destination)) {
      ideas.set(seat.destination, { place: { ...seat.drop, label: seat.destination }, lastTripAt: ride.created_at });
    }
  }
  for (const place of DHAKA_PLACES) {
    if (KNOWN.includes(place.label) && !ideas.has(place.label)) ideas.set(place.label, { place, lastTripAt: null });
  }
  return [...ideas.values()].slice(0, max);
}

/** Where a ride stands for one rider. On a shared ride their own seat decides: the vehicle may be on the way to them while someone else is in it. */
export type RidePart = 'SEARCH' | 'COMING' | 'HERE' | 'TRIP' | 'HANDOVER';

export function ridePart(ride: RideView, seat: PassengerView | undefined): RidePart {
  if (ride.status === 'REQUESTED' || ride.status === 'OFFERING') return 'SEARCH';
  if (ride.status === 'AWAITING_HANDOVER') return 'HANDOVER';
  if (seat ? seat.status === 'PICKED_UP' : ride.status === 'IN_PROGRESS') return 'TRIP';
  return seat?.arrived_at || (ride.status === 'ARRIVED' && !ride.is_shared) ? 'HERE' : 'COMING';
}

/** The first line about a ride that is on. */
export function rideHeadline(ride: RideView, seat: PassengerView | undefined): string {
  switch (ridePart(ride, seat)) {
    case 'SEARCH':
      return 'Finding you a driver';
    case 'HANDOVER':
      return 'Finding you another driver';
    case 'TRIP':
      return `On the way to ${shortLabel(destinationOf(seat))}`;
    case 'HERE':
      return `${driverName(ride)} is here`;
    case 'COMING':
      return `${driverName(ride)} is on the way`;
  }
}

// ---- The dashboard ----

export interface MonthBucket {
  /** 2026-12 */
  key: string;
  /** Dec 2026 */
  label: string;
  /** Dec */
  short: string;
  rides: number;
  spending: number;
}

export interface RiderDashboardStats {
  totalRides: number;
  completedRides: number;
  sharedRides: number;
  totalSpending: number;
  averageFare: number;
  months: MonthBucket[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The Dhaka month of a moment: 2026-12. */
const monthKey = (at: number): string => dhakaDay(at).slice(0, 7);

/** The last months up to now, the oldest first. */
function lastMonths(now: number, count: number): MonthBucket[] {
  const [year, month] = monthKey(now).split('-').map(Number);
  return Array.from({ length: count }, (_, index) => {
    const first = new Date(Date.UTC(year, month - count + index, 1));
    const short = MONTHS[first.getUTCMonth()];
    return { key: first.toISOString().slice(0, 7), label: `${short} ${first.getUTCFullYear()}`, short, rides: 0, spending: 0 };
  });
}

/** Counted from the rides of GET /rides/my only. A cancelled ride counts as a ride, and costs nothing here. */
export function aggregateRiderDashboard(rides: RideView[], viewerId: number | undefined, now: number, monthCount = 6): RiderDashboardStats {
  const months = lastMonths(now, monthCount);
  const stats = { totalRides: rides.length, completedRides: 0, sharedRides: 0, totalSpending: 0 };
  for (const ride of rides) {
    const seat = mySeat(ride, viewerId);
    const isDone = seat ? seat.status === 'DROPPED' : ride.status === 'COMPLETED';
    const fare = isDone ? (seat?.fare_bdt ?? 0) : 0;
    if (ride.is_shared) stats.sharedRides += 1;
    if (isDone) stats.completedRides += 1;
    stats.totalSpending += fare;
    const month = months.find(({ key }) => key === monthKey(Date.parse(ride.completed_at ?? ride.created_at)));
    if (month) {
      month.rides += 1;
      month.spending += fare;
    }
  }
  return { ...stats, averageFare: stats.completedRides > 0 ? stats.totalSpending / stats.completedRides : 0, months };
}

/** The top of a chart's axis: a round number at or above the largest value, and its half is whole too. */
export function axisTop(largest: number): number {
  let size = 1;
  while (10 * size < largest) size *= 10;
  return ([2, 4, 6, 10].find((step) => step * size >= largest) ?? 10) * size;
}
