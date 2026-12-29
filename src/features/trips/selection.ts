import { distanceKm, type Place } from '@/lib/geo';

/** Where a trip starts and ends, and how long the way is. */
export interface TripSelection {
  pickup: Place | null;
  dropoff: Place | null;
  distanceKm: number;
  durationMin: number | null;
  source: 'google-routes' | 'osrm-road' | 'straight-line';
}

export const NO_SELECTION: TripSelection = { pickup: null, dropoff: null, distanceKm: 0, durationMin: null, source: 'straight-line' };

/** The API takes a ride of 0.5 to 100 km. */
export const TRIP_KM = { min: 0.5, max: 100 } as const;

/** At 18 km/h, until the map knows the road. */
const estimateDrivingMin = (km: number): number => Math.max(4, Math.round((km / 18) * 60));

/** A trip between two places, as long as the straight line until the map knows the road. */
export function selectionOf(pickup: Place | null, dropoff: Place | null): TripSelection {
  const straight = pickup && dropoff ? distanceKm(pickup, dropoff) : 0;
  const km = straight > 0 ? Math.max(TRIP_KM.min, straight) : 0;
  return { pickup, dropoff, distanceKm: km, durationMin: km > 0 ? estimateDrivingMin(km) : null, source: 'straight-line' };
}

/** Whether both ends are the same spot, about 10 m apart at most. */
export function isSamePlace({ pickup, dropoff }: Pick<TripSelection, 'pickup' | 'dropoff'>): boolean {
  return Boolean(pickup && dropoff && Math.abs(pickup.lat - dropoff.lat) < 0.0001 && Math.abs(pickup.lng - dropoff.lng) < 0.0001);
}

/** Both ends are known, and the API would take a ride of this length. */
export function isBookable(trip: TripSelection): trip is TripSelection & { pickup: Place; dropoff: Place } {
  return Boolean(trip.pickup && trip.dropoff) && !isSamePlace(trip) && trip.distanceKm >= TRIP_KM.min && trip.distanceKm <= TRIP_KM.max;
}
