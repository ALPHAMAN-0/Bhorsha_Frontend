'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useReducer, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { errorMessage } from '@/lib/api/errors';
import { fetchSocketTicket, getOpsLive } from './api';
import { API_ORIGIN } from './config';
import { initialLiveState, liveReducer, reconnectDelayMs } from './live-state';
import type { DriverLocationEvent, RideUpdatedEvent } from './types';

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'unavailable';

/** How often the snapshot is re-read while the socket is live. */
export const SNAPSHOT_REFRESH_MS = 30_000;

export const opsLiveKey = ['ops', 'live'] as const;

/**
 * The ops map's data: the snapshot (GET /ops/live) for the first paint, then the
 * /ops socket for changes. Every (re)connection gets a fresh one-time ticket and
 * reloads the snapshot, because events sent while the socket was down are lost.
 */
export function useOpsLive() {
  const [state, dispatch] = useReducer(liveReducer, initialLiveState);
  const [status, setStatus] = useState<ConnectionStatus>(API_ORIGIN ? 'connecting' : 'unavailable');
  const [socketError, setSocketError] = useState<string | null>(
    API_ORIGIN ? null : 'NEXT_PUBLIC_API_ORIGIN is not set, so the live connection cannot open',
  );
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
  const refetchRef = useRef(snapshot.refetch);

  useEffect(() => {
    refetchRef.current = snapshot.refetch;
  });

  useEffect(() => {
    if (snapshot.data) dispatch({ type: 'snapshot', snapshot: snapshot.data });
  }, [snapshot.data, snapshot.dataUpdatedAt]);

  useEffect(() => {
    if (!API_ORIGIN) return;

    let closed = false;
    let attempts = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let firstConnect = true;

    const socket: Socket = io(`${API_ORIGIN}/ops`, {
      path: '/socket.io',
      // A fresh ticket for every attempt: a ticket works once.
      auth: (done) => {
        // The effect may already be cleaned up (Strict Mode mounts twice): then
        // spend no ticket and never hand a ticket to a dead socket.
        if (closed) return;
        fetchSocketTicket()
          .then(({ ticket }) => {
            if (!closed) done({ ticket });
          })
          .catch((error: unknown) => {
            if (closed) return;
            setSocketError(errorMessage(error));
            done({});
          });
      },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      attempts = 0;
      setStatus('live');
      setSocketError(null);
      // Events missed while the socket was down are gone: read the truth again.
      if (!firstConnect) void refetchRef.current();
      firstConnect = false;
    });
    socket.on('disconnect', (reason) => {
      if (closed) return;
      setStatus('reconnecting');
      // The server closed it (for example a revoked session): reconnecting is up to us.
      if (reason === 'io server disconnect') scheduleRetry();
    });
    socket.on('connect_error', (error: Error & { data?: { status?: number } }) => {
      if (closed) return;
      setStatus('reconnecting');
      setSocketError(error.message);
      // A refused handshake is not retried by socket.io itself.
      if (!socket.active) scheduleRetry();
    });
    socket.on('driver:location', (event: DriverLocationEvent) => dispatch({ type: 'driver:location', event }));
    socket.on('ride:updated', (event: RideUpdatedEvent) => dispatch({ type: 'ride:updated', event }));

    function scheduleRetry() {
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (!closed) socket.connect();
      }, reconnectDelayMs(attempts++));
    }

    return () => {
      closed = true;
      clearTimeout(retry);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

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
