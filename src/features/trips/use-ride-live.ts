'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLiveSocket } from '@/features/realtime/use-live-socket';
import type { DriverLocationEvent, RideUpdatedEvent } from '@/features/realtime/types';
import { getDriverLocation } from './api';
import { addMessage, tripKeys } from './hooks';
import type { ChatMessage, DriverLocation, SharePrompt } from './types';

/**
 * A ride as it happens, for its rider: the /rider socket says when to read the ride again and
 * brings the driver's position, chat messages and the sharing question into their queries.
 * While it is down (`isLive` false) those queries poll instead.
 */
export function useRideLive(rideId: number | null): { isLive: boolean } {
  const queryClient = useQueryClient();
  const { status } = useLiveSocket('rider', {
    enabled: rideId !== null,
    subject: rideId,
    onConnect: (socket) => {
      socket.emit('ride:join', { rideId });
      // Whatever happened before the join was not heard.
      if (rideId !== null) void queryClient.invalidateQueries({ queryKey: tripKeys.ride(rideId) });
    },
    onEvent: (event, payload) => {
      if (rideId === null) return;
      if (event === 'ride:updated' && (payload as RideUpdatedEvent).rideId === rideId) {
        void queryClient.invalidateQueries({ queryKey: tripKeys.ride(rideId), exact: true });
      } else if (event === 'driver:location' && (payload as DriverLocationEvent).rideId === rideId) {
        const { driverId, lat, lng, at } = payload as DriverLocationEvent;
        queryClient.setQueryData<DriverLocation>(tripKeys.driverLocation(rideId), { driverId, lat, lng, at });
      } else if (event === 'chat:message' && (payload as ChatMessage).ride_id === rideId) {
        queryClient.setQueryData<ChatMessage[]>(tripKeys.chat(rideId), (known) => addMessage(known, payload as ChatMessage));
      } else if (event === 'share:prompt' && (payload as SharePrompt).ride_id === rideId) {
        queryClient.setQueryData(tripKeys.sharePrompt(rideId), payload as SharePrompt);
      }
    },
  });
  return { isLive: status === 'live' };
}

/** Where the driver is: the last known position first, then the socket's, or a poll while it is down. */
export function useDriverLocation(rideId: number, enabled: boolean, isLive: boolean) {
  return useQuery({
    queryKey: tripKeys.driverLocation(rideId),
    queryFn: () => getDriverLocation(rideId),
    enabled,
    refetchInterval: isLive ? 60_000 : 8_000,
  });
}
