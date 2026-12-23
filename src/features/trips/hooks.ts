'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptJoinRequest,
  cancelRide,
  createJoinRequest,
  createRide,
  declineJoinRequest,
  getQuote,
  getRide,
  listAllRides,
  listMyJoinRequests,
  listMyRides,
  listNearbyOffers,
  rateRide,
} from './api';
import {
  type RideFilters,
  type VehicleType,
  TERMINAL_RIDE_STATUSES,
} from './types';

export const tripKeys = {
  all: ['trips'] as const,
  quote: (vehicleType: VehicleType, distanceKm: number, isShared: boolean) =>
    ['trips', 'quote', vehicleType, distanceKm, isShared] as const,
  myRidesRoot: ['trips', 'my'] as const,
  myRides: (page: number, limit: number) => ['trips', 'my', page, limit] as const,
  allRidesRoot: ['trips', 'all'] as const,
  allRides: (filters: RideFilters) => ['trips', 'all', filters] as const,
  ride: (id: number) => ['trips', 'ride', id] as const,
  nearbyOffersRoot: ['sharing', 'nearby'] as const,
  nearbyOffers: (lat: number, lng: number, radiusKm: number) =>
    ['sharing', 'nearby', lat, lng, radiusKm] as const,
  joinRequests: ['sharing', 'join-requests'] as const,
};

export function useQuote(
  params: { vehicle_type: VehicleType; distance_km: number; is_shared: boolean },
  enabled = true,
) {
  const validDistance = Number.isFinite(params.distance_km) && params.distance_km > 0;
  const safeShared = params.vehicle_type === 'BIKE' ? false : params.is_shared;
  return useQuery({
    queryKey: tripKeys.quote(params.vehicle_type, params.distance_km, safeShared),
    queryFn: () =>
      getQuote({
        vehicle_type: params.vehicle_type,
        distance_km: params.distance_km,
        is_shared: safeShared,
      }),
    enabled: enabled && validDistance,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useMyRides(page = 1, limit = 10, pollWhileActive = true) {
  return useQuery({
    queryKey: tripKeys.myRides(page, limit),
    queryFn: () => listMyRides({ page, limit }),
    placeholderData: keepPreviousData,
    refetchInterval: pollWhileActive ? 6_000 : false,
  });
}

export function useAllRides(filters: RideFilters, enabled = true) {
  return useQuery({
    queryKey: tripKeys.allRides(filters),
    queryFn: () => listAllRides(filters),
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: 10_000,
  });
}

/**
 * Polls GET /rides/:id while the ride is still open (course release has no
 * sockets), and stops polling once the ride reaches COMPLETED or CANCELLED.
 */
export function useRide(rideId: number | null, enabled = true) {
  return useQuery({
    queryKey: tripKeys.ride(rideId ?? 0),
    queryFn: () => getRide(rideId!),
    enabled: enabled && rideId !== null && rideId > 0,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && TERMINAL_RIDE_STATUSES.includes(status)) return false;
      return 4_000;
    },
  });
}

export function useNearbyOffers(params: { lat: number; lng: number; radius_km: number }, enabled = true) {
  return useQuery({
    queryKey: tripKeys.nearbyOffers(params.lat, params.lng, params.radius_km),
    queryFn: () => listNearbyOffers(params),
    enabled,
    refetchInterval: 10_000,
    placeholderData: keepPreviousData,
  });
}

export function useMyJoinRequests(enabled = true) {
  return useQuery({
    queryKey: tripKeys.joinRequests,
    queryFn: () => listMyJoinRequests(),
    enabled,
    refetchInterval: 4_000,
  });
}

export function useCreateRide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createRide,
    onSuccess: (ride) => {
      queryClient.setQueryData(tripKeys.ride(ride.id), ride);
      void queryClient.invalidateQueries({ queryKey: tripKeys.myRidesRoot });
      void queryClient.invalidateQueries({ queryKey: tripKeys.allRidesRoot });
    },
  });
}

export function useCancelRide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelRide,
    onSuccess: (ride) => {
      queryClient.setQueryData(tripKeys.ride(ride.id), ride);
      void queryClient.invalidateQueries({ queryKey: tripKeys.myRidesRoot });
      void queryClient.invalidateQueries({ queryKey: tripKeys.allRidesRoot });
    },
  });
}

export function useCreateJoinRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createJoinRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: tripKeys.joinRequests });
      void queryClient.invalidateQueries({ queryKey: tripKeys.nearbyOffersRoot });
    },
  });
}

export function useRespondJoinRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) =>
      accept ? acceptJoinRequest(id) : declineJoinRequest(id),
    onSuccess: (res) => {
      if (res.ride_id) {
        void queryClient.invalidateQueries({ queryKey: tripKeys.ride(res.ride_id) });
      }
      void queryClient.invalidateQueries({ queryKey: tripKeys.joinRequests });
      void queryClient.invalidateQueries({ queryKey: tripKeys.myRidesRoot });
      void queryClient.invalidateQueries({ queryKey: tripKeys.nearbyOffersRoot });
    },
    onError: () => {
      // Refresh requests & offers on 409 so stale expired/taken seats update immediately.
      void queryClient.invalidateQueries({ queryKey: tripKeys.joinRequests });
      void queryClient.invalidateQueries({ queryKey: tripKeys.nearbyOffersRoot });
    },
  });
}

export function useRateRide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rateRide,
    onSuccess: (rating) => {
      void queryClient.invalidateQueries({ queryKey: tripKeys.ride(rating.ride_id) });
      void queryClient.invalidateQueries({ queryKey: tripKeys.myRidesRoot });
    },
  });
}
