'use client';

import { createContext, type ReactNode, use, useCallback, useEffect, useMemo, useRef } from 'react';
import { type ConnectionStatus, useLiveSocket } from './use-live-socket';

interface OpsListener {
  /** On every connection: read again what was missed. Events sent before it are lost. */
  onConnect?: () => void;
  onEvent: (event: string, payload: unknown) => void;
}

interface OpsSocket {
  status: ConnectionStatus;
  error: string | null;
  subscribe: (listener: OpsListener) => () => void;
}

const OpsSocketContext = createContext<OpsSocket | null>(null);

/**
 * One /ops connection for the whole ops console, shared by the SOS alerts of every page and the live
 * map: the API gives a login only 5 socket tickets a minute, and each connection takes one.
 */
export function OpsSocketProvider({ children }: { children: ReactNode }) {
  const listeners = useRef(new Set<OpsListener>());
  const { status, error } = useLiveSocket('ops', {
    onConnect: () => listeners.current.forEach((listener) => listener.onConnect?.()),
    onEvent: (event, payload) => listeners.current.forEach((listener) => listener.onEvent(event, payload)),
  });
  const subscribe = useCallback((listener: OpsListener) => {
    const all = listeners.current;
    all.add(listener);
    return () => void all.delete(listener);
  }, []);
  const socket = useMemo(() => ({ status, error, subscribe }), [status, error, subscribe]);
  return <OpsSocketContext value={socket}>{children}</OpsSocketContext>;
}

/** Listens to the shared connection while the caller is on the page. */
export function useOpsSocket(listener: OpsListener): { status: ConnectionStatus; error: string | null } {
  const socket = use(OpsSocketContext);
  if (!socket) throw new Error('useOpsSocket works only inside OpsSocketProvider');
  const { status, error, subscribe } = socket;
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(
    () =>
      subscribe({
        onConnect: () => latest.current.onConnect?.(),
        onEvent: (event, payload) => latest.current.onEvent(event, payload),
      }),
    [subscribe],
  );
  return { status, error };
}
