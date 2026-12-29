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
  per_min_bdt: number;
  /** Trip time the fare is based on, traffic at this hour included. */
  predicted_minutes: number;
  time_fare_bdt: number;
  subtotal_bdt: number;
  shared_fare_bdt: number;
  share_discount_percent: number;
  surge_multiplier: number;
  /** Why the fare is higher now, in words; null at the normal price. */
  surge_label: string | null;
  total_fare_bdt: number;
  fare_share_bdt: number;
  brta_ceiling_bdt: number;
  currency: string;
  vehicle_types_offered: VehicleType[];
  /** Vehicle types this route does not allow now (deep water, a police directive), with the reason. */
  blocked: Partial<Record<VehicleType, string>>;
}

/** GET /rides/quote query. Both ends are sent so the API can check the route. */
export interface QuoteInput {
  vehicle_type: VehicleType;
  distance_km: number;
  is_shared: boolean;
  origin_lat?: number;
  origin_lng?: number;
  dest_lat?: number;
  dest_lng?: number;
}

/** POST /rides body (modules/trips/dto/create-ride.dto.ts). */
export interface CreateRideInput {
  origin?: string;
  destination?: string;
  distance_km?: number;
  vehicle_type?: VehicleType;
  is_shared?: boolean;
  /** Shared rides only: no man can join. */
  women_only?: boolean;
  origin_lat: number;
  origin_lng: number;
  dest_lat: number;
  dest_lng: number;
}

/** How a finished seat was paid. */
export interface SeatPayment {
  /** What the rider gives the driver by hand: the fare, less bKash and credit, plus old fees. */
  cash_bdt: number;
  bkash_bdt: number;
  /** Change that an earlier driver could not give back. */
  credit_used_bdt: number;
  /** Earlier cancellation fees. */
  fees_bdt: number;
}

/** Passenger seat view (modules/trips/trip-views.ts). */
export interface PassengerView {
  id: number;
  rider_id: number;
  status: PassengerStatus;
  seats: number;
  rider_first_name?: string;
  rider_rating?: number | null;
  join_request_id?: number | null;
  origin?: string | null;
  destination?: string | null;
  pickup?: LatLngPoint;
  drop?: LatLngPoint;
  distance_km?: number;
  fare_bdt?: number;
  ceiling_bdt?: number;
  /** When the driver reached this pickup. */
  arrived_at?: string | null;
  dropped_at?: string | null;
  /** Once dropped off. */
  payment?: SeatPayment;
  /** 4-digit pickup PIN; sent only to the rider who owns this seat. */
  pickup_pin?: string;
}

/** Ride view returned by /rides, /rides/my, /rides/:id and /rides/:id/cancel. */
export interface RideView {
  id: number;
  status: RideStatus;
  vehicle_type: VehicleType;
  is_shared: boolean;
  women_only: boolean;
  seats_total: number;
  seats_free: number;
  driver_id: number | null;
  vehicle_id: number | null;
  /** Who is coming and in what: how the rider finds the right vehicle. */
  driver_first_name?: string | null;
  driver_rating?: number | null;
  vehicle_reg_no?: string | null;
  cancel_reason: RideCancelReason | null;
  created_at: string;
  accepted_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  /** Where the search for a driver stands. NONE: drivers pick from the open list themselves. */
  dispatch_status: 'NONE' | 'SEARCHING' | 'ASSIGNED' | 'NO_DRIVERS' | 'CANCELLED';
  passengers: PassengerView[];
}

/** GET /rides/{id}/cancel-fee, and `cancellation` in the answer to a cancel. */
export interface Cancellation {
  fee_charged: boolean;
  fee_bdt: number;
  reason: string;
  /** The reason in words, for the rider. */
  message: string;
  free_until: string | null;
}

export type CancelledRide = RideView & { cancellation?: Cancellation | null };

/** GET /rides/{id}/driver-location, and the `driver:location` socket event. */
export interface DriverLocation extends LatLngPoint {
  driverId: number;
  at: string;
}

/** GET /rides/{id}/handover: another driver takes over after a breakdown. */
export interface Handover {
  ride_id: number;
  handover_status: 'NONE' | 'WAITING' | 'TAKEN' | 'FAILED';
  deadline: string | null;
}

/** The driver of a solo ride asks its rider to open it for sharing; one question, 60 seconds. */
export interface SharePrompt {
  id: number;
  ride_id: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  solo_fare_tk: number;
  shared_fare_tk: number;
  saving_tk: number;
  expires_at: string;
}

/** One message between the rider and the driver. Phone numbers in it are hidden. */
export interface ChatMessage {
  id: number;
  ride_id: number;
  rider_id: number;
  from: 'RIDER' | 'DRIVER';
  sender_first_name: string;
  text: string;
  masked: boolean;
  sent_at: string;
}

export const CHAT_MAX_LENGTH = 500;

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
  driver_first_name?: string | null;
  driver_rating?: number | null;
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
  driver_first_name?: string | null;
  driver_rating?: number | null;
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

export const RATING_COMMENT_MAX = 500;

/** The API keeps one comment: the chips that were chosen, then the rider's own words. */
export const ratingComment = ({ tags, comment }: { tags: string[]; comment: string }): string | undefined =>
  [tags.join(', '), comment.trim()].filter(Boolean).join('. ') || undefined;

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
/** A ride with a driver that is not over. */
export const DRIVEN_RIDE_STATUSES: readonly RideStatus[] = ['ACCEPTED', 'ARRIVED', 'IN_PROGRESS'];

/** Who drives: on a ride, a seat on offer, or a request to join. */
type Driver = Pick<RideView, 'driver_id' | 'driver_first_name' | 'driver_rating'>;

/** "Karim", or "Driver #5" from an API that does not send the name. */
export function driverName(driver: Driver): string {
  return driver.driver_first_name || `Driver #${driver.driver_id}`;
}

/** "Karim · 4.8 ★", or the name alone before anyone has rated them. */
export function driverLabel(driver: Driver): string {
  return driver.driver_rating != null ? `${driverName(driver)} · ${driver.driver_rating.toFixed(1)} ★` : driverName(driver);
}

export function riderName(seat: Pick<PassengerView, 'rider_id' | 'rider_first_name'>): string {
  return seat.rider_first_name || `Rider #${seat.rider_id}`;
}

/** Finds the viewer's own seat on a ride (falling back to pickup_pin ownership when id is omitted). */
export function mySeat(ride: RideView, viewerId?: number): PassengerView | undefined {
  if (viewerId !== undefined) {
    // Who cancelled and then joined again has two seats. Like in the API, the live one counts, or else the newest.
    const mine = ride.passengers.filter((p) => p.rider_id === viewerId).sort((a, b) => b.id - a.id);
    return mine.find((p) => LIVE_SEAT_STATUSES.includes(p.status)) ?? mine[0] ?? ride.passengers.find((p) => p.pickup_pin !== undefined);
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

/** True when this rider was driven and is out again. A shared ride can finish without a rider who cancelled or did not come. */
export function isTripOverForRider(ride: RideView, viewerId?: number): boolean {
  const seat = mySeat(ride, viewerId);
  return seat ? seat.status === 'DROPPED' : ride.status === 'COMPLETED';
}

/** The vehicle broke down and nobody took over: the rider got out there. Somebody who got out earlier had arrived. */
export function isCutShort(ride: RideView, seat: PassengerView | undefined): boolean {
  if (ride.cancel_reason !== 'HANDOVER_FAILED' || seat?.status !== 'DROPPED') return false;
  // The API ends the ride and these seats in one step, so both times are the same.
  return Boolean(seat.dropped_at && ride.cancelled_at && seat.dropped_at >= ride.cancelled_at);
}

/** A fare never goes up. It goes down when the rider lets others join, and when the trip is cut short. */
export function fareLabel(ride: RideView, seat: PassengerView | undefined): string {
  if (isCutShort(ride, seat)) return 'Fare for the part you rode';
  return ride.is_shared ? 'Your fare, locked' : 'Fare, locked at booking';
}

/** Remaining whole seconds until an ISO timestamp (clamped at 0). */
export function remainingSeconds(iso: string, now = Date.now()): number {
  const diff = Math.ceil((new Date(iso).getTime() - now) / 1000);
  return Math.max(0, Number.isFinite(diff) ? diff : 0);
}

/** The invites from drivers that this rider can still answer. */
export function openInvites(requests: JoinRequestView[] | undefined, dismissed: readonly number[]): JoinRequestView[] {
  return (requests ?? []).filter(
    (request) =>
      request.initiated_by === 'DRIVER' &&
      request.status === 'PENDING' &&
      remainingSeconds(request.expires_at) > 0 &&
      !dismissed.includes(request.id),
  );
}

/** Why a ride ended early, for its rider. */
export const CANCEL_TEXT: Record<RideCancelReason, string> = {
  RIDER_CANCELLED: 'You cancelled this ride.',
  DRIVER_CANCELLED: 'The driver cancelled this ride. It costs you nothing.',
  NO_DRIVER_FOUND: 'No driver was free for this ride. It costs you nothing.',
  HANDOVER_FAILED: 'The vehicle broke down and no other driver was free. It costs you nothing.',
  JOINED_ANOTHER_RIDE: 'You joined another ride instead.',
};

/** Why this rider was not driven. The ride itself may have gone on with others. */
export function endReason(ride: RideView, seat: PassengerView | undefined): string {
  if (seat?.status === 'NO_SHOW') return 'The driver waited at the pickup and marked you as not coming.';
  return ride.cancel_reason ? CANCEL_TEXT[ride.cancel_reason] : 'Your seat on this ride was cancelled.';
}
