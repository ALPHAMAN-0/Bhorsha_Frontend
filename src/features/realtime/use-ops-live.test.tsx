import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activeRides } from './live-state';
import { OpsSocketProvider } from './ops-socket';
import type { OpsLiveSnapshot } from './types';
import { SNAPSHOT_GAP_MS, useOpsLive } from './use-ops-live';

const { socket, getOpsLive } = vi.hoisted(() => ({
  socket: { onConnect: () => {}, onEvent: (() => {}) as (event: string, payload: unknown) => void },
  getOpsLive: vi.fn(),
}));
vi.mock('./use-live-socket', () => ({
  useLiveSocket: (_namespace: string, options: typeof socket) => {
    Object.assign(socket, options);
    return { status: 'live', error: null };
  },
}));
vi.mock('./api', () => ({ getOpsLive }));

const at = '2026-12-24T10:00:00.000Z';
const snapshot = (...rideIds: number[]): OpsLiveSnapshot => ({
  city: 'dhaka',
  at,
  drivers: [],
  rides: rideIds.map((rideId) => ({ rideId, status: 'ACCEPTED', version: 1, vehicleType: 'CAR', driverId: 5, isShared: false, seatsFree: 0, createdAt: at })),
});
const accepted = (rideId: number) => act(() => socket.onEvent('ride:updated', { rideId, status: 'ACCEPTED', version: 1, at }));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('useOpsLive', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    getOpsLive.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('reads the details of new rides at once, and those of a busy moment together', async () => {
    getOpsLive.mockResolvedValue(snapshot());
    const client = new QueryClient();
    const { result } = renderHook(() => useOpsLive(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>
          <OpsSocketProvider>{children}</OpsSocketProvider>
        </QueryClientProvider>
      ),
    });
    await wait(10);
    expect(getOpsLive).toHaveBeenCalledTimes(1);

    getOpsLive.mockResolvedValue(snapshot(21));
    accepted(21);
    expect(activeRides(result.current.state)[0]).toMatchObject({ rideId: 21, driverId: null });
    await wait(10);
    expect(getOpsLive).toHaveBeenCalledTimes(2);
    expect(activeRides(result.current.state)[0]).toMatchObject({ rideId: 21, driverId: 5, vehicleType: 'CAR' });

    getOpsLive.mockResolvedValue(snapshot(21, 22, 23));
    accepted(22);
    accepted(23);
    await wait(SNAPSHOT_GAP_MS - 100);
    expect(getOpsLive).toHaveBeenCalledTimes(2);
    await wait(200);
    expect(getOpsLive).toHaveBeenCalledTimes(3);
    expect(activeRides(result.current.state).map(({ driverId }) => driverId)).toEqual([5, 5, 5]);

    // What happened before a connection is in the snapshot only.
    await wait(SNAPSHOT_GAP_MS);
    act(() => socket.onConnect());
    await wait(10);
    expect(getOpsLive).toHaveBeenCalledTimes(4);
  });
});
