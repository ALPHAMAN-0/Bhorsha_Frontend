import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tripKeys } from '../hooks';
import type { ChatMessage } from '../types';
import { useRideLive } from '../use-ride-live';

const { socket } = vi.hoisted(() => ({
  socket: { options: null as null | { onConnect: (s: unknown) => void; onEvent: (event: string, payload: unknown) => void } },
}));

vi.mock('@/features/realtime/use-live-socket', () => ({
  useLiveSocket: (_namespace: string, options: typeof socket.options) => {
    socket.options = options;
    return { status: 'live', error: null };
  },
}));

const message = (id: number, ride_id = 48): ChatMessage => ({
  id,
  ride_id,
  rider_id: 3,
  from: 'DRIVER',
  sender_first_name: 'Karim',
  text: `message ${id}`,
  masked: false,
  sent_at: '2026-12-24T10:00:00.000Z',
});

describe('useRideLive', () => {
  let client: QueryClient;
  beforeEach(() => {
    client = new QueryClient();
    renderHook(() => useRideLive(48), {
      wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
  });

  it('joins the ride on every connection and reads again what it may have missed', () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const emit = vi.fn();
    socket.options?.onConnect({ emit });
    expect(emit).toHaveBeenCalledWith('ride:join', { rideId: 48 });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: tripKeys.ride(48) });
  });

  it('reads the ride again when it changed, and ignores other rides', () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    socket.options?.onEvent('ride:updated', { rideId: 99, status: 'ACCEPTED', version: 2, at: '' });
    expect(invalidate).not.toHaveBeenCalled();
    socket.options?.onEvent('ride:updated', { rideId: 48, status: 'ACCEPTED', version: 2, at: '' });
    // The sharing question and the handover hang on this key, so they are read again as well.
    expect(invalidate).toHaveBeenCalledWith({ queryKey: tripKeys.ride(48) });
    expect(tripKeys.sharePrompt(48).slice(0, 3)).toEqual([...tripKeys.ride(48)]);
  });

  it('reads the invites again at once when one came or was answered', () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    socket.options?.onEvent('join:updated', { requestId: 91 });
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: tripKeys.joinRequests });
  });

  it('keeps the last position of the driver', () => {
    const at = '2026-12-24T10:00:00.000Z';
    socket.options?.onEvent('driver:location', { driverId: 5, rideId: 48, lat: 23.75, lng: 90.38, at });
    expect(client.getQueryData(tripKeys.driverLocation(48))).toEqual({ driverId: 5, lat: 23.75, lng: 90.38, at });
  });

  it('adds a chat message once and in order', () => {
    socket.options?.onEvent('chat:message', message(2));
    socket.options?.onEvent('chat:message', message(1));
    socket.options?.onEvent('chat:message', message(2));
    socket.options?.onEvent('chat:message', message(3, 99));
    expect(client.getQueryData<ChatMessage[]>(tripKeys.chat(48))?.map((one) => one.id)).toEqual([1, 2]);
  });
});
