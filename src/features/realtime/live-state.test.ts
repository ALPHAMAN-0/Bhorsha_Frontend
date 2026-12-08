import { describe, expect, it } from 'vitest';
import {
  activeRides,
  initialLiveState,
  liveReducer,
  type LiveState,
  onlineDrivers,
  reconnectDelayMs,
} from './live-state';
import type { OpsLiveSnapshot } from './types';

const snapshot: OpsLiveSnapshot = {
  city: 'dhaka',
  at: '2026-12-08T10:00:00.000Z',
  drivers: [
    { driverId: 5, lat: 23.78, lng: 90.4, lastLocationAt: '2026-12-08T09:59:50.000Z', vehicleTypes: ['bike'], rideId: 11, rideStatus: 'ACCEPTED' },
    { driverId: 6, lat: null, lng: null, lastLocationAt: null, vehicleTypes: ['car', 'cng'], rideId: null, rideStatus: null },
  ],
  rides: [
    { rideId: 11, status: 'ACCEPTED', version: 3, vehicleType: 'bike', driverId: 5, isShared: false, seatsFree: 0, createdAt: '2026-12-08T09:50:00.000Z' },
    { rideId: 12, status: 'REQUESTED', version: 1, vehicleType: 'car', driverId: null, isShared: true, seatsFree: 2, createdAt: '2026-12-08T09:55:00.000Z' },
  ],
};

const loaded = (): LiveState => liveReducer(initialLiveState, { type: 'snapshot', snapshot });

describe('snapshot', () => {
  it('fills the state and marks it loaded', () => {
    const state = loaded();
    expect(state.loaded).toBe(true);
    expect(state.snapshotAt).toBe(snapshot.at);
    expect(onlineDrivers(state).map((d) => d.driverId)).toEqual([5, 6]);
    expect(activeRides(state).map((r) => r.rideId)).toEqual([12, 11]);
    expect(state.drivers[6].lat).toBeNull();
  });

  it('removes drivers and rides that the new snapshot no longer lists', () => {
    const next = liveReducer(loaded(), {
      type: 'snapshot',
      snapshot: { ...snapshot, drivers: [snapshot.drivers[0]], rides: [snapshot.rides[1]] },
    });
    expect(Object.keys(next.drivers)).toEqual(['5']);
    expect(Object.keys(next.rides)).toEqual(['12']);
  });

  it('never moves a ride or a position backwards', () => {
    let state = loaded();
    state = liveReducer(state, { type: 'ride:updated', event: { rideId: 11, status: 'IN_PROGRESS', version: 5, at: 'x' } });
    state = liveReducer(state, { type: 'driver:location', event: { driverId: 5, rideId: 11, lat: 23.9, lng: 90.5, at: '2026-12-08T10:00:05.000Z' } });
    const next = liveReducer(state, { type: 'snapshot', snapshot });
    expect(next.rides[11].status).toBe('IN_PROGRESS');
    expect(next.rides[11].version).toBe(5);
    expect(next.drivers[5].lat).toBe(23.9);
  });
});

describe('ride:updated', () => {
  it('applies a newer version', () => {
    const next = liveReducer(loaded(), { type: 'ride:updated', event: { rideId: 11, status: 'ARRIVED', version: 4, at: 'x' } });
    expect(next.rides[11]).toMatchObject({ status: 'ARRIVED', version: 4, vehicleType: 'bike' });
  });

  it('drops an event with the same or an older version and returns the same state', () => {
    const state = loaded();
    expect(liveReducer(state, { type: 'ride:updated', event: { rideId: 11, status: 'ARRIVED', version: 3, at: 'x' } })).toBe(state);
    expect(liveReducer(state, { type: 'ride:updated', event: { rideId: 11, status: 'REQUESTED', version: 1, at: 'x' } })).toBe(state);
  });

  it('adds a ride that the snapshot did not know, without details', () => {
    const next = liveReducer(loaded(), { type: 'ride:updated', event: { rideId: 99, status: 'REQUESTED', version: 1, at: 'x' } });
    expect(next.rides[99]).toMatchObject({ rideId: 99, status: 'REQUESTED', vehicleType: null, driverId: null });
  });

  it('takes a finished ride off the active list, frees its driver and keeps ignoring older events', () => {
    let state = liveReducer(loaded(), { type: 'ride:updated', event: { rideId: 11, status: 'COMPLETED', version: 9, at: 'x' } });
    expect(activeRides(state).map((r) => r.rideId)).toEqual([12]);
    expect(state.drivers[5].rideId).toBeNull();
    const again = liveReducer(state, { type: 'ride:updated', event: { rideId: 11, status: 'IN_PROGRESS', version: 8, at: 'x' } });
    expect(again).toBe(state);
    state = again;
    expect(activeRides(state)).toHaveLength(1);
  });

  it('ignores malformed events', () => {
    const state = loaded();
    for (const event of [
      { rideId: 'a', status: 'X', version: 1, at: 'x' },
      { rideId: 11, status: '', version: 9, at: 'x' },
      { rideId: 11, status: 'ARRIVED', version: Number.NaN, at: 'x' },
      null,
    ]) {
      expect(liveReducer(state, { type: 'ride:updated', event: event as never })).toBe(state);
    }
  });
});

describe('driver:location', () => {
  it('moves a known driver and keeps its vehicle types', () => {
    const next = liveReducer(loaded(), { type: 'driver:location', event: { driverId: 5, rideId: 11, lat: 23.79, lng: 90.41, at: '2026-12-08T10:00:10.000Z' } });
    expect(next.drivers[5]).toMatchObject({ lat: 23.79, lng: 90.41, vehicleTypes: ['bike'], rideId: 11 });
  });

  it('gives a driver without a position its first position and the ride from the event', () => {
    const next = liveReducer(loaded(), { type: 'driver:location', event: { driverId: 6, rideId: 12, lat: 23.8, lng: 90.3, at: '2026-12-08T10:00:10.000Z' } });
    expect(next.drivers[6]).toMatchObject({ lat: 23.8, lng: 90.3, rideId: 12 });
  });

  it('adds a driver that came online after the snapshot', () => {
    const next = liveReducer(loaded(), { type: 'driver:location', event: { driverId: 40, rideId: null, lat: 23.7, lng: 90.4, at: '2026-12-08T10:01:00.000Z' } });
    expect(next.drivers[40]).toMatchObject({ vehicleTypes: [], rideId: null });
  });

  it('drops a position older than the one held', () => {
    const state = loaded();
    const next = liveReducer(state, { type: 'driver:location', event: { driverId: 5, rideId: 11, lat: 1, lng: 1, at: '2026-12-08T09:00:00.000Z' } });
    expect(next).toBe(state);
  });

  it('ignores impossible coordinates and malformed payloads', () => {
    const state = loaded();
    for (const event of [
      { driverId: 5, rideId: 11, lat: 91, lng: 90, at: '2026-12-08T10:00:10.000Z' },
      { driverId: 5, rideId: 11, lat: 23, lng: 181, at: '2026-12-08T10:00:10.000Z' },
      { driverId: 5, rideId: 11, lat: '23', lng: 90, at: '2026-12-08T10:00:10.000Z' },
      undefined,
    ]) {
      expect(liveReducer(state, { type: 'driver:location', event: event as never })).toBe(state);
    }
  });

  it('does not change the state it was given', () => {
    const state = loaded();
    const before = JSON.stringify(state);
    liveReducer(state, { type: 'driver:location', event: { driverId: 5, rideId: 11, lat: 23.79, lng: 90.41, at: '2026-12-08T10:00:10.000Z' } });
    expect(JSON.stringify(state)).toBe(before);
  });
});

describe('reconnectDelayMs', () => {
  it('doubles from one second and stops at thirty', () => {
    expect([0, 1, 2, 3].map(reconnectDelayMs)).toEqual([1000, 2000, 4000, 8000]);
    expect(reconnectDelayMs(5)).toBe(30_000);
    expect(reconnectDelayMs(500)).toBe(30_000);
    expect(reconnectDelayMs(-3)).toBe(1000);
  });
});
