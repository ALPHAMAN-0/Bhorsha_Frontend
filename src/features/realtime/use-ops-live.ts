'use client';

import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { getOpsLive } from './api';
import { initialLiveState, liveReducer, needsSnapshot } from './live-state';
import type { DriverLocationEvent, RideUpdatedEvent } from './types';
import { useLiveSocket } from './use-live-socket';

export type { ConnectionStatus } from './use-live-socket';

/** How often the snapshot is re-read while the socket is live. */
export const SNAPSHOT_REFRESH_MS = 30_000;
/** The details of new rides are read together, at most this often. */
export const DETAILS_GAP_MS = 2_000;

export const opsLiveKey = ['ops', 'live'] as const;

/**
 * The ops map's data: the snapshot (GET /ops/live) for the first paint, then the
 * /ops socket for changes. Every reconnection reloads the snapshot, because
 * events sent while the socket was down are lost.
 */
export function useOpsLive() {
  const [state, dispatch] = useReducer(liveReducer, initialLiveState);
  const refetchRef = useRef<() => unknown>(() => undefined);
  const readDetails = useThrottled(refetchRef, DETAILS_GAP_MS);
  const { status, error: socketError } = useLiveSocket('ops', {
    onConnect: (_socket, isReconnect) => {
      if (isReconnect) void refetchRef.current();
    },
    onEvent: (event, payload) => {
      if (event === 'driver:location') dispatch({ type: event, event: payload as DriverLocationEvent });
      else if (event === 'ride:updated') {
        if (needsSnapshot(state, payload as RideUpdatedEvent)) readDetails();
        dispatch({ type: event, event: payload as RideUpdatedEvent });
      }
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

/** Runs it soon, and never more often than every gapMs: the calls in between share one run. */
function useThrottled(run: { readonly current: () => unknown }, gapMs: number): () => void {
  const state = useRef<{ timer?: ReturnType<typeof setTimeout>; last: number }>({ last: 0 });
  useEffect(() => {
    const held = state.current;
    return () => {
      clearTimeout(held.timer);
      held.timer = undefined;
    };
  }, []);
  return useCallback(() => {
    const held = state.current;
    held.timer ??= setTimeout(
      () => {
        held.timer = undefined;
        held.last = Date.now();
        void run.current();
      },
      Math.max(0, held.last + gapMs - Date.now()),
    );
  }, [run, gapMs]);
}
