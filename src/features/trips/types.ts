/**
 * Types matching Bhorsha_Backend's trips, pricing and sharing modules
 * (bhorsha/src/modules/trips, pricing, sharing). Money values from the API
 * are in Tk (BDT).
 */

export const VEHICLE_TYPES = ['CAR', 'BIKE', 'CNG'] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export const RIDE_STATUSES = [
  'REQUESTED',
  'OFFERING',
  'ACCEPTED',
  'ARRIVED',
  'IN_PROGRESS',
  'AWAITING_HANDOVER',
  'COMPLETED',
  'CANCELLED',
] as const;
export type RideStatus = (typeof RIDE_STATUSES)[number];

export type RideCancelReason =
  | 'RIDER_CANCELLED'
  | 'DRIVER_CANCELLED'
  | 'NO_DRIVER_FOUND'
  | 'HANDOVER_FAILED'
  | 'JOINED_ANOTHER_RIDE';

export type PassengerStatus = 'CONFIRMED' | 'PICKED_UP' | 'DROPPED' | 'CANCELLED' | 'NO_SHOW';

export type JoinRequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
export type JoinInitiator = 'RIDER' | 'DRIVER';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

/** GET /rides/quote response (modules/pricing/pricing.service.ts). */
export interface QuoteResult {
  vehicle_type: VehicleType;
  distance_km: number;
  is_shared: boolean;
  base_fare_bdt: number;
  base_distance_km: number;
  per_km_bdt: number;
  subtotal_bdt: number;
  shared_fare_bdt: number;
  share_discount_percent: number;
  surge_multiplier: number;
  total_fare_bdt: number;
  fare_share_bdt: number;
  brta_ceiling_bdt: number;
  currency: string;
}

/** POST /rides body (modules/trips/dto/create-ride.dto.ts). */
export interface CreateRideInput {
  origin?: string;
  destination?: string;
  distance_km?: number;
  vehicle_type?: VehicleType;
  is_shared?: boolean;
  women_only?: boolean;
  origin_lat: number;
  origin_lng: number;
  dest_lat: number;
  dest_lng: number;
}

/** Passenger seat view (modules/trips/trip-views.ts). */
export interface PassengerView {
  id: number;
  rider_id: number;
  status: PassengerStatus;
  seats: number;
  join_request_id?: number | null;
  origin?: string | null;
  destination?: string | null;
  pickup?: LatLngPoint;
  drop?: LatLngPoint;
  distance_km?: number;
  fare_bdt?: number;
  ceiling_bdt?: number;
  /** 4-digit pickup PIN; sent only to the rider who owns this seat. */
  pickup_pin?: string;
}

/** Ride view returned by /rides, /rides/my, /rides/:id and /rides/:id/cancel. */
export interface RideView {
  id: number;
  status: RideStatus;
  vehicle_type: VehicleType;
  is_shared: boolean;
  seats_total: number;
  seats_free: number;
  driver_id: number | null;
  vehicle_id: number | null;
  cancel_reason: RideCancelReason | null;
  created_at: string;
  accepted_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  passengers: PassengerView[];
}

export type RideFilters = {
  page: number;
  limit: number;
  status?: RideStatus;
};

/** Item returned by GET /route-offers/nearby. */
export interface NearbyOffer {
  kind: 'RIDE' | 'ROUTE_OFFER';
  ride_id: number | null;
  route_offer_id: number | null;
  driver_id: number;
  vehicle_type: VehicleType;
  seats_available: number;
  status: string;
  distance_km: number;
  expires_at: string | null;
}

/** POST /join-requests body (modules/sharing/dto/create-join-request.dto.ts). Send exactly one of ride_id or route_offer_id. */
export interface CreateJoinRequestInput {
  ride_id?: number;
  route_offer_id?: number;
  seats?: number;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_lat: number;
  dropoff_lng: number;
  distance_km?: number;
}

/** JoinRequest view returned by /join-requests/* endpoints. */
export interface JoinRequestView {
  id: number;
  ride_id: number | null;
  route_offer_id: number | null;
  rider_id: number;
  driver_id: number;
  initiated_by: JoinInitiator;
  seats: number;
  pickup: LatLngPoint;
  drop: LatLngPoint;
  distance_km: number;
  quoted_fare_bdt: number;
  ceiling_bdt: number;
  status: JoinRequestStatus;
  expires_at: string;
  decided_at: string | null;
  created_at: string;
}

export type AcceptJoinRequestResult = JoinRequestView & {
  seat?: PassengerView;
};

/** POST /ratings body (modules/trips/dto/create-rating.dto.ts). */
export interface CreateRatingInput {
  ride_id: number;
  ratee_id: number;
  score: number;
  comment?: string;
}

export interface RatingResult {
  id: number;
  ride_id: number;
  from_user_id: number;
  to_user_id: number;
  stars: number;
  comment: string | null;
  created_at: string;
}

export const TERMINAL_RIDE_STATUSES: readonly RideStatus[] = ['COMPLETED', 'CANCELLED'];
export const LIVE_SEAT_STATUSES: readonly PassengerStatus[] = ['CONFIRMED', 'PICKED_UP'];

/** Finds the viewer's own seat on a ride (falling back to pickup_pin ownership when id is omitted). */
export function mySeat(ride: RideView, viewerId?: number): PassengerView | undefined {
  if (viewerId !== undefined) {
    return ride.passengers.find((p) => p.rider_id === viewerId) ?? ride.passengers.find((p) => p.pickup_pin !== undefined);
  }
  return ride.passengers.find((p) => p.pickup_pin !== undefined) ?? ride.passengers[0];
}

/** True when the ride is still live for this rider (not completed, cancelled, dropped, or no-show). */
export function isRideLiveForRider(ride: RideView, viewerId?: number): boolean {
  if (TERMINAL_RIDE_STATUSES.includes(ride.status)) return false;
  const seat = mySeat(ride, viewerId);
  if (!seat) return true;
  return LIVE_SEAT_STATUSES.includes(seat.status);
}

/** True when the rider's part of the trip has finished and ratings can be submitted. */
export function isTripOverForRider(ride: RideView, viewerId?: number): boolean {
  const seat = mySeat(ride, viewerId);
  return ride.status === 'COMPLETED' || seat?.status === 'DROPPED';
}

/** Remaining whole seconds until an ISO timestamp (clamped at 0). */
export function remainingSeconds(iso: string, now = Date.now()): number {
  const diff = Math.ceil((new Date(iso).getTime() - now) / 1000);
  return Math.max(0, Number.isFinite(diff) ? diff : 0);
}
