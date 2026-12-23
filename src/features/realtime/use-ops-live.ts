'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useReducer, useRef } from 'react';
import { getOpsLive } from './api';
import { initialLiveState, liveReducer } from './live-state';
import type { DriverLocationEvent, RideUpdatedEvent } from './types';
import { useLiveSocket } from './use-live-socket';

export type { ConnectionStatus } from './use-live-socket';

/** How often the snapshot is re-read while the socket is live. */
export const SNAPSHOT_REFRESH_MS = 30_000;

export const opsLiveKey = ['ops', 'live'] as const;

/**
 * The ops map's data: the snapshot (GET /ops/live) for the first paint, then the
 * /ops socket for changes. Every reconnection reloads the snapshot, because
 * events sent while the socket was down are lost.
 */
export function useOpsLive() {
  const [state, dispatch] = useReducer(liveReducer, initialLiveState);
  const refetchRef = useRef<() => unknown>(() => undefined);
  const { status, error: socketError } = useLiveSocket('ops', {
    onConnect: (_socket, isReconnect) => {
      if (isReconnect) void refetchRef.current();
    },
    onEvent: (event, payload) => {
      if (event === 'driver:location') dispatch({ type: event, event: payload as DriverLocationEvent });
      else if (event === 'ride:updated') dispatch({ type: event, event: payload as RideUpdatedEvent });
    },
  });
  const snapshot = useQuery({
    queryKey: opsLiveKey,
    queryFn: getOpsLive,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // A driver going offline sends no event: while the socket is live, re-read
    // the snapshot so offline drivers leave the map. (Without a live socket the
    // reconnect already reloads it.)
    refetchInterval: status === 'live' ? SNAPSHOT_REFRESH_MS : false,
  });
  useEffect(() => {
    refetchRef.current = snapshot.refetch;
  });

  useEffect(() => {
    if (snapshot.data) dispatch({ type: 'snapshot', snapshot: snapshot.data });
  }, [snapshot.data, snapshot.dataUpdatedAt]);

  return {
    state,
    status,
    socketError,
    isLoading: snapshot.isPending,
    error: snapshot.error,
    refetch: snapshot.refetch,
    isRefetching: snapshot.isRefetching,
  };
}
