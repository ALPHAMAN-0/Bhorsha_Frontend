import type {
  DriverLocationEvent,
  OpsDriverSnapshot,
  OpsLiveSnapshot,
  OpsRideSnapshot,
  RideUpdatedEvent,
} from './types';

/**
 * The ops map's state and the reducer that folds the first snapshot and the
 * socket events into it. Pure, so it is tested without a browser or a socket.
 *
 * Rules (README "Live tracking and sockets"):
 *  - a `ride:updated` whose version is not newer than the one held is dropped;
 *  - a `driver:location` older than the position held is dropped;
 *  - a snapshot is authoritative for which drivers are online and which rides
 *    are active, but never moves a ride or a position backwards.
 */

export const TERMINAL_RIDE_STATUSES = ['COMPLETED', 'CANCELLED'] as const;

export function isTerminal(status: string): boolean {
  return (TERMINAL_RIDE_STATUSES as readonly string[]).includes(status);
}

export interface LiveDriver {
  driverId: number;
  lat: number | null;
  lng: number | null;
  /** When the position was taken (ISO). */
  at: string | null;
  vehicleTypes: string[];
  rideId: number | null;
}

export interface LiveRide {
  rideId: number;
  status: string;
  version: number;
  /** Known only from a snapshot; a ride first seen in an event has no details yet. */
  vehicleType: string | null;
  driverId: number | null;
  isShared: boolean;
  seatsFree: number | null;
  createdAt: string | null;
}

export interface LiveState {
  loaded: boolean;
  /** When the last snapshot was taken (ISO). */
  snapshotAt: string | null;
  drivers: Record<number, LiveDriver>;
  rides: Record<number, LiveRide>;
}

export type LiveAction =
  | { type: 'snapshot'; snapshot: OpsLiveSnapshot }
  | { type: 'driver:location'; event: DriverLocationEvent }
  | { type: 'ride:updated'; event: RideUpdatedEvent };

export const initialLiveState: LiveState = { loaded: false, snapshotAt: null, drivers: {}, rides: {} };

function time(iso: string | null): number {
  const value = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(value) ? Number.NEGATIVE_INFINITY : value;
}

const isNum = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function validLocation(event: DriverLocationEvent): boolean {
  return (
    isNum(event?.driverId) &&
    isNum(event.lat) &&
    isNum(event.lng) &&
    event.lat >= -90 &&
    event.lat <= 90 &&
    event.lng >= -180 &&
    event.lng <= 180 &&
    typeof event.at === 'string' &&
    (event.rideId === null || isNum(event.rideId))
  );
}

function validRideEvent(event: RideUpdatedEvent): boolean {
  return isNum(event?.rideId) && isNum(event.version) && typeof event.status === 'string' && event.status.length > 0;
}

function fromSnapshotDriver(driver: OpsDriverSnapshot, held: LiveDriver | undefined): LiveDriver {
  const heldIsNewer = held !== undefined && time(held.at) > time(driver.lastLocationAt);
  return {
    driverId: driver.driverId,
    lat: heldIsNewer ? held.lat : driver.lat,
    lng: heldIsNewer ? held.lng : driver.lng,
    at: heldIsNewer ? held.at : driver.lastLocationAt,
    vehicleTypes: driver.vehicleTypes ?? [],
    rideId: driver.rideId,
  };
}

function fromSnapshotRide(ride: OpsRideSnapshot, held: LiveRide | undefined): LiveRide {
  // A newer event may have arrived while the snapshot was loading: keep it.
  if (held && held.version > ride.version) {
    return { ...held, vehicleType: ride.vehicleType, driverId: ride.driverId, isShared: ride.isShared, seatsFree: ride.seatsFree, createdAt: ride.createdAt };
  }
  return {
    rideId: ride.rideId,
    status: ride.status,
    version: ride.version,
    vehicleType: ride.vehicleType,
    driverId: ride.driverId,
    isShared: ride.isShared,
    seatsFree: ride.seatsFree,
    createdAt: ride.createdAt,
  };
}

export function liveReducer(state: LiveState, action: LiveAction): LiveState {
  switch (action.type) {
    case 'snapshot': {
      const { snapshot } = action;
      const drivers: Record<number, LiveDriver> = {};
      for (const driver of snapshot.drivers) drivers[driver.driverId] = fromSnapshotDriver(driver, state.drivers[driver.driverId]);
      const rides: Record<number, LiveRide> = {};
      for (const ride of snapshot.rides) rides[ride.rideId] = fromSnapshotRide(ride, state.rides[ride.rideId]);
      return { loaded: true, snapshotAt: snapshot.at, drivers, rides };
    }

    case 'driver:location': {
      const { event } = action;
      if (!validLocation(event)) return state;
      const held = state.drivers[event.driverId];
      if (held && time(held.at) > time(event.at)) return state; // an older position arrived late
      const driver: LiveDriver = {
        driverId: event.driverId,
        lat: event.lat,
        lng: event.lng,
        at: event.at,
        vehicleTypes: held?.vehicleTypes ?? [],
        rideId: event.rideId,
      };
      return { ...state, drivers: { ...state.drivers, [event.driverId]: driver } };
    }

    case 'ride:updated': {
      const { event } = action;
      if (!validRideEvent(event)) return state;
      const held = state.rides[event.rideId];
      if (held && event.version <= held.version) return state; // not newer: drop
      const ride: LiveRide = held
        ? { ...held, status: event.status, version: event.version }
        : {
            rideId: event.rideId,
            status: event.status,
            version: event.version,
            vehicleType: null,
            driverId: null,
            isShared: false,
            seatsFree: null,
            createdAt: null,
          };

      // A finished ride frees its driver.
      let drivers = state.drivers;
      if (isTerminal(event.status)) {
        const freed = Object.values(state.drivers).filter((driver) => driver.rideId === event.rideId);
        if (freed.length > 0) {
          drivers = { ...state.drivers };
          for (const driver of freed) drivers[driver.driverId] = { ...driver, rideId: null };
        }
      }
      return { ...state, drivers, rides: { ...state.rides, [event.rideId]: ride } };
    }
  }
}

/** Active rides, newest first. Finished rides stay in the state only so their late events stay dropped. */
export function activeRides(state: LiveState): LiveRide[] {
  return Object.values(state.rides)
    .filter((ride) => !isTerminal(ride.status))
    .sort((a, b) => b.rideId - a.rideId);
}

export function onlineDrivers(state: LiveState): LiveDriver[] {
  return Object.values(state.drivers).sort((a, b) => a.driverId - b.driverId);
}

export function hasPosition(driver: LiveDriver): driver is LiveDriver & { lat: number; lng: number } {
  return driver.lat !== null && driver.lng !== null;
}

/** The socket reconnect delay: 1 s, 2 s, 4 s ... up to 30 s. */
export function reconnectDelayMs(attempt: number): number {
  return Math.min(30_000, 1000 * 2 ** Math.max(0, Math.min(attempt, 10)));
}
