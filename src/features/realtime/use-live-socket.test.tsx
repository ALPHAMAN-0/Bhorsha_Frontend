import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLiveSocket } from './use-live-socket';

const { io, fetchSocketTicket } = vi.hoisted(() => ({ io: vi.fn(), fetchSocketTicket: vi.fn() }));
vi.mock('socket.io-client', () => ({ io }));
vi.mock('./api', () => ({ fetchSocketTicket }));
vi.mock('./config', () => ({ API_ORIGIN: 'https://api.test' }));

type Handler = (...args: unknown[]) => void;

/** The parts of a Socket.IO socket that the hook uses. `tell` plays an event of the server. */
function fakeSocket() {
  const handlers = new Map<string, Handler>();
  return {
    active: false,
    on: vi.fn((event: string, handler: Handler) => handlers.set(event, handler)),
    onAny: vi.fn((handler: Handler) => handlers.set('*', handler)),
    connect: vi.fn(),
    disconnect: vi.fn(),
    offAny: vi.fn(),
    removeAllListeners: vi.fn(),
    tell: (event: string, ...args: unknown[]) => act(() => handlers.get(event)?.(...args)),
  };
}

describe('useLiveSocket', () => {
  let socket: ReturnType<typeof fakeSocket>;

  beforeEach(() => {
    socket = fakeSocket();
    io.mockReset().mockReturnValue(socket);
    fetchSocketTicket.mockReset().mockResolvedValue({ ticket: 'once' });
  });
  afterEach(() => vi.useRealTimers());

  it('connects to its part of the API with a ticket, and passes the events on', async () => {
    const onEvent = vi.fn();
    const { result } = renderHook(() => useLiveSocket('ops', { onEvent }));
    expect(result.current.status).toBe('connecting');
    await waitFor(() => expect(io).toHaveBeenCalledWith('https://api.test/ops', expect.anything()));

    const done = vi.fn();
    (io.mock.calls[0]?.[1] as { auth: (done: Handler) => void }).auth(done);
    await waitFor(() => expect(done).toHaveBeenCalledWith({ ticket: 'once' }));

    socket.tell('connect');
    expect(result.current).toEqual({ status: 'live', error: null });
    socket.tell('*', 'sos:new', { id: 4 });
    expect(onEvent).toHaveBeenCalledWith('sos:new', { id: 4 });
  });

  it('opens nothing when the page is left before the library has loaded', async () => {
    renderHook(() => useLiveSocket('ops', { onEvent: () => undefined })).unmount();
    await act(async () => {
      await import('socket.io-client');
    });
    expect(io).not.toHaveBeenCalled();
  });

  it('tries again by itself after the API refused it', async () => {
    const { result } = renderHook(() => useLiveSocket('ops', { onEvent: () => undefined }));
    await waitFor(() => expect(io).toHaveBeenCalled());
    vi.useFakeTimers();
    socket.tell('connect_error', new Error('Ticket expired'));
    expect(result.current).toEqual({ status: 'reconnecting', error: 'Ticket expired' });
    vi.advanceTimersByTime(60_000);
    expect(socket.connect).toHaveBeenCalled();
  });

  it('closes the connection when the page is left', async () => {
    const { unmount } = renderHook(() => useLiveSocket('ops', { onEvent: () => undefined }));
    await waitFor(() => expect(io).toHaveBeenCalled());
    unmount();
    expect(socket.disconnect).toHaveBeenCalled();
  });
});
