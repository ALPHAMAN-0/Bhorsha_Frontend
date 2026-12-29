/** Mirrors the backend's trips, pricing and sharing modules (bhorsha/src/modules/trips, sharing). */
import { api, type Page, type Query } from '@/lib/api/client';
import type {
  AcceptJoinRequestResult,
  CreateJoinRequestInput,
  CreateRatingInput,
  CreateRideInput,
  JoinRequestView,
  NearbyOffer,
  QuoteResult,
  RatingResult,
  RideFilters,
  RideView,
  VehicleType,
} from './types';

/** GET /rides/quote: upfront fare estimate with BRTA legal ceiling clamp. */
export const getQuote = (params: {
  vehicle_type: VehicleType;
  distance_km: number;
  is_shared: boolean;
}) => api.get<QuoteResult>('/rides/quote', params as Query);

/** POST /rides: books a solo or shared ride with locked fare and pickup PIN. */
export const createRide = (input: CreateRideInput) => {
  const payload: CreateRideInput = {
    vehicle_type: input.vehicle_type,
    is_shared: input.vehicle_type === 'BIKE' ? false : Boolean(input.is_shared),
    ...(input.women_only ? { women_only: true } : {}),
    origin_lat: input.origin_lat,
    origin_lng: input.origin_lng,
    dest_lat: input.dest_lat,
    dest_lng: input.dest_lng,
    ...(input.origin?.trim() ? { origin: input.origin.trim().slice(0, 200) } : {}),
    ...(input.destination?.trim() ? { destination: input.destination.trim().slice(0, 200) } : {}),
    ...(input.distance_km !== undefined ? { distance_km: input.distance_km } : {}),
  };
  return api.post<RideView>('/rides', payload);
};

/** GET /rides/my: list rides I booked, joined or drove (newest first). */
export const listMyRides = (params: { page: number; limit: number }): Promise<Page<RideView>> =>
  api.page<RideView>('/rides/my', params as Query);

/** GET /rides: list all platform rides for Admin / Support oversight. */
export const listAllRides = (filters: RideFilters): Promise<Page<RideView>> =>
  api.page<RideView>('/rides', filters as Query);

/** GET /rides/{id}: fetch one ride with passenger statuses and seat details. */
export const getRide = (id: number) => api.get<RideView>(`/rides/${id}`);

/** POST /rides/{id}/cancel: rider cancels own seat before pickup; driver cancels ride. */
export const cancelRide = (id: number) => api.post<RideView>(`/rides/${id}/cancel`);

/** GET /route-offers/nearby: running shared rides and open route offers within radius_km. */
export const listNearbyOffers = (params?: { lat?: number; lng?: number; radius_km?: number }) =>
  api.get<NearbyOffer[]>('/route-offers/nearby', params as Query);

/**
 * POST /join-requests: ask to join a running shared ride or open route offer.
 * Sends strictly one of ride_id or route_offer_id to satisfy DTO validation.
 */
export const createJoinRequest = (input: CreateJoinRequestInput) => {
  const payload: CreateJoinRequestInput = {
    ...(input.ride_id !== undefined ? { ride_id: input.ride_id } : { route_offer_id: input.route_offer_id }),
    seats: input.seats ?? 1,
    pickup_lat: input.pickup_lat,
    pickup_lng: input.pickup_lng,
    dropoff_lat: input.dropoff_lat,
    dropoff_lng: input.dropoff_lng,
    ...(input.distance_km !== undefined ? { distance_km: input.distance_km } : {}),
  };
  return api.post<JoinRequestView>('/join-requests', payload);
};

/** GET /join-requests/my: requests and driver invites sent or received. */
export const listMyJoinRequests = () => api.get<JoinRequestView[]>('/join-requests/my');

/** POST /join-requests/{id}/accept: runs the atomic seat transaction (409 if seat taken). */
export const acceptJoinRequest = (id: number) =>
  api.post<AcceptJoinRequestResult>(`/join-requests/${id}/accept`);

/** POST /join-requests/{id}/decline: declines a pending join request or driver invite. */
export const declineJoinRequest = (id: number) =>
  api.post<JoinRequestView>(`/join-requests/${id}/decline`);

/** POST /ratings: rate driver or co-rider (1-5 stars) after trip completion. */
export const rateRide = (input: CreateRatingInput) => {
  const payload: CreateRatingInput = {
    ride_id: input.ride_id,
    ratee_id: input.ratee_id,
    score: input.score,
    ...(input.comment?.trim() ? { comment: input.comment.trim().slice(0, 500) } : {}),
  };
  return api.post<RatingResult>('/ratings', payload);
};
