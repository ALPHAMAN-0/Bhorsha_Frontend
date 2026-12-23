'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptJoinRequest,
  answerSharePrompt,
  cancelRide,
  createJoinRequest,
  createRide,
  declineJoinRequest,
  getCancelFee,
  getHandover,
  getQuote,
  getRide,
  getSharePrompt,
  listAllRides,
  listChat,
  listMyJoinRequests,
  listMyRides,
  listNearbyOffers,
  rateRide,
  retryDispatch,
  sendChat,
} from './api';
import { type ChatMessage, type QuoteInput, type RideFilters, TERMINAL_RIDE_STATUSES } from './types';

export const tripKeys = {
  all: ['trips'] as const,
  quote: (input: QuoteInput) => ['trips', 'quote', input] as const,
  myRidesRoot: ['trips', 'my'] as const,
  myRides: (page: number, limit: number) => ['trips', 'my', page, limit] as const,
  allRidesRoot: ['trips', 'all'] as const,
  allRides: (filters: RideFilters) => ['trips', 'all', filters] as const,
  ride: (id: number) => ['trips', 'ride', id] as const,
  cancelFee: (id: number) => ['trips', 'ride', id, 'cancel-fee'] as const,
  driverLocation: (id: number) => ['trips', 'ride', id, 'driver-location'] as const,
  handover: (id: number) => ['trips', 'ride', id, 'handover'] as const,
  sharePrompt: (id: number) => ['trips', 'ride', id, 'share-prompt'] as const,
  chat: (id: number) => ['trips', 'ride', id, 'chat'] as const,
  nearbyOffersRoot: ['sharing', 'nearby'] as const,
  nearbyOffers: (lat: number, lng: number, radiusKm: number) =>
    ['sharing', 'nearby', lat, lng, radiusKm] as const,
  joinRequests: ['sharing', 'join-requests'] as const,
};

export function useQuote(params: QuoteInput, enabled = true) {
  const validDistance = Number.isFinite(params.distance_km) && params.distance_km > 0;
  const input = { ...params, is_shared: params.vehicle_type === 'BIKE' ? false : params.is_shared };
  return useQuery({
    queryKey: tripKeys.quote(input),
    queryFn: () => getQuote(input),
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
 * GET /rides/:id, read again until the ride is over. With a live socket the events
 * say when to read, so polling is only the safety net behind them.
 */
export function useRide(rideId: number | null, isLive = false) {
  return useQuery({
    queryKey: tripKeys.ride(rideId ?? 0),
    queryFn: () => getRide(rideId!),
    enabled: rideId !== null && rideId > 0,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && TERMINAL_RIDE_STATUSES.includes(status)) return false;
      return isLive ? 20_000 : 4_000;
    },
  });
}

/** Asked fresh every time the cancel dialog opens: the free window closes while the rider waits. */
export function useCancelFee(rideId: number, enabled: boolean) {
  return useQuery({ queryKey: tripKeys.cancelFee(rideId), queryFn: () => getCancelFee(rideId), enabled, staleTime: 0, gcTime: 0, retry: false });
}

export function useRetryDispatch(rideId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => retryDispatch(rideId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: tripKeys.ride(rideId), exact: true }),
  });
}

export function useHandover(rideId: number) {
  return useQuery({ queryKey: tripKeys.handover(rideId), queryFn: () => getHandover(rideId), refetchInterval: 10_000 });
}

/** `ride:updated` brings the question at once; while the socket is down a poll finds it within its 60 seconds. */
export function useSharePrompt(rideId: number, enabled: boolean, isLive: boolean) {
  return useQuery({
    queryKey: tripKeys.sharePrompt(rideId),
    queryFn: () => getSharePrompt(rideId),
    enabled,
    refetchInterval: (query) => (query.state.data || isLive ? false : 10_000),
  });
}

export function useAnswerSharePrompt(rideId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) => answerSharePrompt(id, accept),
    onSuccess: (prompt) => queryClient.setQueryData(tripKeys.sharePrompt(rideId), prompt),
    // Accepting changes the fare and opens the ride.
    onSettled: () => queryClient.invalidateQueries({ queryKey: tripKeys.ride(rideId) }),
  });
}

/** Adds a message once: the sender gets it from the answer and from the socket. */
export function addMessage(messages: ChatMessage[] | undefined, message: ChatMessage): ChatMessage[] {
  if (messages?.some((known) => known.id === message.id)) return messages;
  return [...(messages ?? []), message].sort((a, b) => a.id - b.id);
}

export function useRideChat(rideId: number, isLive: boolean) {
  return useQuery({
    queryKey: tripKeys.chat(rideId),
    queryFn: () => listChat(rideId),
    refetchInterval: isLive ? false : 8_000,
  });
}

export function useSendChat(rideId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => sendChat(rideId, text),
    onSuccess: (message) =>
      queryClient.setQueryData<ChatMessage[]>(tripKeys.chat(rideId), (known) => addMessage(known, message)),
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
