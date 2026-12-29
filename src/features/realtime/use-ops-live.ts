'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { useRead } from '@/lib/api/use-read';
import { initialLiveState, liveReducer, needsSnapshot } from './live-state';
import { useOpsSocket } from './ops-socket';
import { opsLiveRead } from './reads';
import type { DriverLocationEvent, OpsLiveSnapshot, RideUpdatedEvent } from './types';

export type { ConnectionStatus } from './use-live-socket';

/** How often the snapshot is re-read while the socket is live, and while it is not. */
export const SNAPSHOT_REFRESH_MS = 30_000;
export const SNAPSHOT_REFRESH_OFFLINE_MS = 10_000;
/** New connections and new rides read it sooner, but at most this often. */
export const SNAPSHOT_GAP_MS = 2_000;

/**
 * The ops map's data: the snapshot (GET /ops/live) for the first paint, then the
 * /ops socket for changes. Every connection reloads the snapshot, because
 * events sent before it are lost.
 */
export function useOpsLive() {
  const queryClient = useQueryClient();
  // It starts with the snapshot that is already there, for example from the server.
  const [state, dispatch] = useReducer(liveReducer, initialLiveState, (empty) => {
    const snapshot = queryClient.getQueryData<OpsLiveSnapshot>(opsLiveRead.queryKey);
    return snapshot ? liveReducer(empty, { type: 'snapshot', snapshot }) : empty;
  });
  const refetchRef = useRef<() => unknown>(() => undefined);
  const readSnapshot = useThrottled(refetchRef, SNAPSHOT_GAP_MS);
  const { status, error: socketError } = useOpsSocket({
    onConnect: readSnapshot,
    onEvent: (event, payload) => {
      if (event === 'driver:location') dispatch({ type: event, event: payload as DriverLocationEvent });
      else if (event === 'ride:updated') {
        if (needsSnapshot(state, payload as RideUpdatedEvent)) readSnapshot();
        dispatch({ type: event, event: payload as RideUpdatedEvent });
      }
    },
  });
  const snapshot = useRead(opsLiveRead, {
    // Coming back to the page reads it again: the page heard no events while it was hidden.
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // A driver going offline sends no event, so the snapshot is re-read while the socket is live.
    // Without a socket it is all the page has: the network may block it for as long as the page is open.
    refetchInterval: status === 'live' ? SNAPSHOT_REFRESH_MS : SNAPSHOT_REFRESH_OFFLINE_MS,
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
