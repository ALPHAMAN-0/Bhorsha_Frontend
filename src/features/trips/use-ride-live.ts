'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLiveSocket } from '@/features/realtime/use-live-socket';
import type { DriverLocationEvent, RideUpdatedEvent } from '@/features/realtime/types';
import { getDriverLocation } from './api';
import { addMessage, tripKeys } from './hooks';
import type { ChatMessage, DriverLocation } from './types';

/**
 * A ride as it happens, for its rider: the /rider socket says when to read the ride again and
 * brings the driver's position and chat messages. While it is down (`isLive` false) the queries
 * poll instead.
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
      if (event === 'join:updated') {
        // A driver invited this rider, or answered them: there are only seconds to react.
        void queryClient.invalidateQueries({ queryKey: tripKeys.joinRequests });
        return;
      }
      if (event === 'ride:updated' && (payload as RideUpdatedEvent).rideId === rideId) {
        // Also what hangs on the ride: the driver's sharing question comes as this event too.
        void queryClient.invalidateQueries({ queryKey: tripKeys.ride(rideId) });
      } else if (event === 'driver:location' && (payload as DriverLocationEvent).rideId === rideId) {
        const { driverId, lat, lng, at } = payload as DriverLocationEvent;
        queryClient.setQueryData<DriverLocation>(tripKeys.driverLocation(rideId), { driverId, lat, lng, at });
      } else if (event === 'chat:message' && (payload as ChatMessage).ride_id === rideId) {
        queryClient.setQueryData<ChatMessage[]>(tripKeys.chat(rideId), (known) => addMessage(known, payload as ChatMessage));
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
