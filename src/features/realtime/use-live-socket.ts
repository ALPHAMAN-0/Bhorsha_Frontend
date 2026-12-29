'use client';

import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { errorMessage } from '@/lib/api/errors';
import { fetchSocketTicket } from './api';
import { API_ORIGIN } from './config';
import { reconnectDelayMs } from './live-state';

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'unavailable';

interface LiveSocketOptions {
  /** Connect only while there is something to listen to. */
  enabled?: boolean;
  /** A new value opens a new connection, for example the ride being watched. */
  subject?: number | null;
  /** On every (re)connection: join rooms and re-read what was missed. */
  onConnect?: (socket: Socket, isReconnect: boolean) => void;
  onEvent: (event: string, payload: unknown) => void;
}

/**
 * One Socket.IO namespace of the API, kept connected. Every attempt gets a fresh one-time ticket,
 * and attempts the server refused are repeated here, because socket.io itself does not.
 */
export function useLiveSocket(
  namespace: 'ops' | 'rider',
  { enabled = true, subject = null, onConnect, onEvent }: LiveSocketOptions,
): { status: ConnectionStatus; error: string | null } {
  const [status, setStatus] = useState<ConnectionStatus>(API_ORIGIN ? 'connecting' : 'unavailable');
  const [error, setError] = useState<string | null>(
    API_ORIGIN ? null : 'NEXT_PUBLIC_API_ORIGIN is not set, so the live connection cannot open',
  );
  const handlers = useRef({ onConnect, onEvent });

  useEffect(() => {
    handlers.current = { onConnect, onEvent };
  });

  useEffect(() => {
    if (!API_ORIGIN || !enabled) return;

    let closed = false;
    let attempts = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let isReconnect = false;
    let socket: Socket | undefined;

    async function open() {
      // Loaded when the page is on the screen already: no page waits for this library.
      const { io } = await import('socket.io-client');
      if (closed) return;
      const opened = io(`${API_ORIGIN}/${namespace}`, {
        path: '/socket.io',
        // The next connection may be for another ride: never share one that is closing.
        forceNew: true,
        auth: (done) => {
          // The effect may already be cleaned up (Strict Mode mounts twice): then
          // spend no ticket and never hand a ticket to a dead socket.
          if (closed) return;
          fetchSocketTicket()
            .then(({ ticket }) => {
              if (!closed) done({ ticket });
            })
            .catch((reason: unknown) => {
              if (closed) return;
              setError(errorMessage(reason));
              done({});
            });
        },
        transports: ['websocket', 'polling'],
      });
      socket = opened;

      opened.on('connect', () => {
        attempts = 0;
        setStatus('live');
        setError(null);
        handlers.current.onConnect?.(opened, isReconnect);
        isReconnect = true;
      });
      opened.on('disconnect', (reason) => {
        if (closed) return;
        setStatus('reconnecting');
        // The server closed it (for example a revoked session): reconnecting is up to us.
        if (reason === 'io server disconnect') scheduleRetry();
      });
      opened.on('connect_error', (reason) => {
        if (closed) return;
        setStatus('reconnecting');
        setError(reason.message);
        // A refused handshake is not retried by socket.io itself.
        if (!opened.active) scheduleRetry();
      });
      opened.onAny((event: string, payload: unknown) => handlers.current.onEvent(event, payload));
    }

    function connect() {
      if (closed) return;
      if (socket) {
        socket.connect();
        return;
      }
      open().catch((reason: unknown) => {
        // The library did not load, for example without a network.
        if (closed) return;
        setStatus('reconnecting');
        setError(errorMessage(reason));
        scheduleRetry();
      });
    }

    function scheduleRetry() {
      clearTimeout(retry);
      retry = setTimeout(connect, reconnectDelayMs(attempts++));
    }

    connect();

    return () => {
      closed = true;
      clearTimeout(retry);
      socket?.removeAllListeners();
      socket?.offAny();
      socket?.disconnect();
      setStatus('connecting');
    };
  }, [namespace, enabled, subject]);

  return { status, error };
}
