import { secondsUntil } from './clock';
import { distanceKm } from './places';
import { PIN_LENGTH } from './schemas';
import type { DriverStatus, Passenger, Point, Ride, RideStatus } from './types';

/** A ride that still holds the driver, a broken-down one waiting for another driver included. */
export const ACTIVE_STATUSES: readonly RideStatus[] = [
  'ACCEPTED',
  'ARRIVED',
  'IN_PROGRESS',
  'AWAITING_HANDOVER',
];

/** The API lets the driver mark a no-show 5 minutes after arriving (README §12). */
export const NO_SHOW_WAIT_MS = 5 * 60_000;

/** The driver's running ride, if any, from GET /rides/my. */
export function activeRideOf(
  rides: Ride[],
  driverId: number,
): Ride | undefined {
  return rides.find(
    (ride) =>
      ride.driver_id === driverId && ACTIVE_STATUSES.includes(ride.status),
  );
}

export function isBrokenDown(ride: Ride): boolean {
  return ride.status === 'AWAITING_HANDOVER';
}

function hasSomeoneOnBoard(ride: Ride): boolean {
  return ride.passengers.some((p) => p.status === 'PICKED_UP');
}

/** Riders still on the ride: waiting for pickup or on board. */
export function livePassengers(ride: Ride): Passenger[] {
  return ride.passengers.filter(
    (p) => p.status === 'CONFIRMED' || p.status === 'PICKED_UP',
  );
}

/** One rider, on board: the whole trip is theirs. */
export function isAloneOnBoard(ride: Ride): boolean {
  const live = livePassengers(ride);
  return (
    live.length === 1 && live[0].status === 'PICKED_UP' && !isBrokenDown(ride)
  );
}

/** Whom "I've arrived" goes to: the first rider the driver has not reached yet. */
export function nextPickup(ride: Ride): Passenger | undefined {
  return isBrokenDown(ride)
    ? undefined
    : ride.passengers.find((p) => p.status === 'CONFIRMED' && !p.arrived_at);
}

export interface Stop {
  passenger: Passenger;
  kind: 'pickup' | 'drop';
  point: Point;
  /** The driver said "I have arrived" here. */
  isHere: boolean;
}

/** The place of the last stop the driver made, or null when it is not known. */
function lastStopMade(ride: Ride): Point | null {
  const made = ride.passengers.flatMap((p) => [
    ...(p.pickup && p.arrived_at
      ? [{ at: p.arrived_at, point: p.pickup }]
      : []),
    ...(p.drop && p.dropped_at ? [{ at: p.dropped_at, point: p.drop }] : []),
  ]);
  return (
    made.reduce<(typeof made)[number] | null>(
      (last, stop) =>
        !last || Date.parse(stop.at) > Date.parse(last.at) ? stop : last,
      null,
    )?.point ?? null
  );
}

/**
 * The stops still to make, in the order to drive them: the rider at the door first, then always the
 * nearest stop, as the API assumes when it lets a rider join. It counts from the last stop made, not
 * from the car, so the order does not jump while driving. Pickups keep the API's own order: that is
 * whom "I have arrived" goes to.
 */
export function stopsOf(ride: Ride): Stop[] {
  if (isBrokenDown(ride)) {
    return [];
  }
  const pickups: Stop[] = [];
  const drops: Stop[] = [];
  for (const passenger of livePassengers(ride)) {
    const isHere = isWaitingAtPickup(passenger);
    if (passenger.status === 'PICKED_UP') {
      if (passenger.drop) {
        drops.push({
          passenger,
          kind: 'drop',
          point: passenger.drop,
          isHere: false,
        });
      }
    } else if (passenger.pickup) {
      const stop: Stop = {
        passenger,
        kind: 'pickup',
        point: passenger.pickup,
        isHere,
      };
      if (isHere) {
        pickups.unshift(stop);
      } else {
        pickups.push(stop);
      }
    }
  }

  const order: Stop[] = [];
  let from = lastStopMade(ride);
  while (pickups.length > 0 || drops.length > 0) {
    const ready = [...pickups.slice(0, 1), ...drops];
    const start = from;
    const next =
      ready[0].isHere || !start
        ? ready[0]
        : ready.reduce((near, stop) =>
            distanceKm(start, stop.point) < distanceKm(start, near.point)
              ? stop
              : near,
          );
    order.push(next);
    from = next.point;
    if (next.kind === 'drop') {
      drops.splice(drops.indexOf(next), 1);
    } else {
      pickups.shift();
      const { passenger } = next;
      if (passenger.drop) {
        drops.push({
          passenger,
          kind: 'drop',
          point: passenger.drop,
          isHere: false,
        });
      }
    }
  }
  return order;
}

/** Where to drive now. */
export function nextStop(ride: Ride): Stop | null {
  return stopsOf(ride)[0] ?? null;
}

/** More than one rider still on the ride: the driver needs the order of the stops. */
export function hasManyRiders(ride: Ride): boolean {
  return livePassengers(ride).length > 1 && !isBrokenDown(ride);
}

/** What the riders pay together, those already dropped off included. */
export function rideTotalTk(ride: Ride): number {
  return ride.passengers
    .filter((p) => ['CONFIRMED', 'PICKED_UP', 'DROPPED'].includes(p.status))
    .reduce((sum, p) => sum + (p.fare_bdt ?? 0), 0);
}

/** "3 of 4 seats". */
export function seatsTakenWords(ride: Ride): string {
  const taken = livePassengers(ride).reduce((sum, p) => sum + p.seats, 0);
  return `${taken} of ${seatWords(taken + ride.seats_free)}`;
}

/** How much of a rider's trip is done, from 0 to 1 and in straight lines. */
export function tripProgress(
  point: Point | null,
  { pickup, drop }: Passenger,
): number | null {
  const whole = pickup && drop ? distanceKm(pickup, drop) : 0;
  return point && drop && whole > 0
    ? Math.max(0, 1 - distanceKm(point, drop) / whole)
    : null;
}

/** The ride's riders, the one of the next stop on top. */
export function stopFirst(ride: Ride): Passenger[] {
  const first = nextStop(ride)?.passenger;
  return first
    ? [first, ...ride.passengers.filter((p) => p !== first)]
    : ride.passengers;
}

/** The driver can cancel the whole ride only before anyone is on board. */
export function canCancel(ride: Ride): boolean {
  return (
    ACTIVE_STATUSES.includes(ride.status) &&
    !isBrokenDown(ride) &&
    !hasSomeoneOnBoard(ride)
  );
}

/** A breakdown is reported with riders on board; before that, the driver cancels. */
export function canReportBreakdown(ride: Ride): boolean {
  return ride.status === 'IN_PROGRESS' && hasSomeoneOnBoard(ride);
}

/** A solo car or CNG with a rider can be opened for sharing; a bike has one seat. */
export function canAskToShare(ride: Ride): boolean {
  return (
    !ride.is_shared &&
    ride.vehicle_type !== 'BIKE' &&
    !isBrokenDown(ride) &&
    livePassengers(ride).length > 0
  );
}

/** Riders can ask to join this ride, so the app watches for their requests. */
export function takesJoinRequests(ride: Ride): boolean {
  return ride.is_shared && !isBrokenDown(ride) && ride.seats_free > 0;
}

/** The driver is at this rider's pickup and can take the PIN. */
export function isWaitingAtPickup(passenger: Passenger): boolean {
  return passenger.status === 'CONFIRMED' && Boolean(passenger.arrived_at);
}

const BANGLA_ZERO = '০'.charCodeAt(0);

/** The PIN in what the driver typed. A Bangla keyboard gives ০-৯. */
export function pinDigits(typed: string): string {
  return typed
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - BANGLA_ZERO))
    .replace(/\D/g, '')
    .slice(0, PIN_LENGTH);
}

/** Seconds until a no-show is allowed; 0 when it is allowed now. */
export function noShowSecondsLeft(arrivedAt: string, now: number): number {
  return secondsUntil(Date.parse(arrivedAt) + NO_SHOW_WAIT_MS, now);
}

const VEHICLE_WORDS: Record<string, string> = {
  BIKE: 'Bike',
  CAR: 'Car',
  CNG: 'CNG',
};

export function vehicleWords(type: string): string {
  return VEHICLE_WORDS[type] ?? type;
}

const RIDE_WORDS: Record<RideStatus, string> = {
  REQUESTED: 'Looking for a driver',
  ACCEPTED: 'Go to the pickup',
  ARRIVED: 'At the pickup',
  IN_PROGRESS: 'On the trip',
  AWAITING_HANDOVER: 'Waiting for a driver',
  COMPLETED: 'Finished',
  CANCELLED: 'Cancelled',
};

export function rideWords(status: RideStatus): string {
  return RIDE_WORDS[status] ?? status;
}

export function passengerWords(passenger: Passenger): string {
  switch (passenger.status) {
    case 'CONFIRMED':
      return passenger.arrived_at ? 'You are here' : 'Pick up';
    case 'PICKED_UP':
      return 'On board';
    case 'DROPPED':
      return 'Dropped off';
    case 'NO_SHOW':
      return 'Did not come';
    default:
      return 'Cancelled';
  }
}

/**
 * What changed on the driver's ride since the last look that they did not do themselves, or null:
 * the rider cancelled or agreed to share, someone left a shared ride, or someone joined it.
 */
export function rideNews(before: Ride, rides: Ride[]): string | null {
  const now = rides.find((ride) => ride.id === before.id);
  if (now?.status === 'CANCELLED') {
    return endedNews(now);
  }
  if (now?.is_shared && !before.is_shared) {
    const [rider] = livePassengers(now);
    return `${rider ? riderName(rider) : 'Your rider'} said yes. Other riders can join now.`;
  }
  for (const passenger of now?.passengers ?? []) {
    const was = before.passengers.find((p) => p.id === passenger.id);
    if (!was && passenger.status === 'CONFIRMED') {
      return `${riderName(passenger)} joined your ride.`;
    }
    if (was?.status === 'CONFIRMED' && passenger.status === 'CANCELLED') {
      return `${riderName(passenger)} cancelled.`;
    }
  }
  return null;
}

function endedNews(ride: Ride): string | null {
  switch (ride.cancel_reason) {
    case 'RIDER_CANCELLED':
      // A no-show ends the ride with this reason too; the driver has just marked that one.
      return ride.passengers.some((p) => p.status === 'NO_SHOW')
        ? null
        : 'Your rider cancelled the ride.';
    case 'DRIVER_CANCELLED':
    case 'HANDOVER_FAILED': // the breakdown card says it
      return null;
    default:
      return 'This ride was cancelled.';
  }
}

/**
 * The API sets a driver offline when their location has been quiet for 2 minutes (a locked
 * phone), or when they are suspended. It does not say which. chosen: what the driver last
 * pressed, as their own "Go offline" is no news.
 */
export function statusNews(
  before: DriverStatus | undefined,
  now: DriverStatus,
  chosen: DriverStatus | null,
): string | null {
  return before === 'ONLINE' && now === 'OFFLINE' && chosen !== 'OFFLINE'
    ? 'You are offline now. You get no rides until you go online again.'
    : null;
}

export function formatTk(amount: number): string {
  return `Tk ${amount.toFixed(2)}`;
}

/** "KH" for Karim Hossain. */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return ends.map((word) => word[0].toUpperCase()).join('');
}

/** "1 seat", "2 seats". */
export function seatWords(seats: number): string {
  return `${seats} ${seats === 1 ? 'seat' : 'seats'}`;
}

/** What a driver knows of a rider: on a seat, or on a request to join. */
type Rider = Pick<Passenger, 'rider_id' | 'rider_first_name' | 'rider_rating'>;

export function riderName(rider: Rider): string {
  return rider.rider_first_name ?? `Rider #${rider.rider_id}`;
}

/** "★ 4.5", or "new rider" before anyone has rated them. */
export function riderStars(rider: Rider): string {
  return rider.rider_rating == null
    ? 'new rider'
    : `★ ${rider.rider_rating.toFixed(1)}`;
}

export function riderLabel(rider: Rider): string {
  return `${riderName(rider)} · ${riderStars(rider)}`;
}

/** A map of the stop. */
export function mapLink(point: Point): string {
  return `https://www.openstreetmap.org/?mlat=${point.lat}&mlon=${point.lng}#map=17/${point.lat}/${point.lng}`;
}

/** The way there by road, turn by turn; only the place while the driver's own is not known. */
export function directionsLink(from: Point | null, to: Point): string {
  return from
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${from.lat},${from.lng};${to.lat},${to.lng}`
    : mapLink(to);
}
