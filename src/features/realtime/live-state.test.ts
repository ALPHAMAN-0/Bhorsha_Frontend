import { describe, expect, it } from 'vitest';
import {
  activeRides,
  driverText,
  needsSnapshot,
  initialLiveState,
  liveReducer,
  type LiveState,
  onlineDrivers,
  reconnectDelayMs,
  isStaleDriver,
  FINISHED_RIDE_TTL_MS,
  DRIVER_STALE_AFTER_MS,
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
    expect(activeRides(next).map((r) => r.rideId)).toEqual([12]);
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

describe('snapshot and finished rides', () => {
  const later = (ms: number): OpsLiveSnapshot => ({ ...snapshot, at: new Date(Date.parse(snapshot.at) + ms).toISOString(), rides: [snapshot.rides[1]] });

  it('keeps a finished ride across a snapshot so a late older event is still dropped', () => {
    const done = liveReducer(loaded(), { type: 'ride:updated', event: { rideId: 11, status: 'COMPLETED', version: 9, at: '2026-12-08T10:00:20.000Z' } });
    const next = liveReducer(done, { type: 'snapshot', snapshot: later(30_000) });
    expect(next.rides[11]).toMatchObject({ status: 'COMPLETED', version: 9 });
    expect(activeRides(next).map((r) => r.rideId)).toEqual([12]);
    const late = liveReducer(next, { type: 'ride:updated', event: { rideId: 11, status: 'IN_PROGRESS', version: 8, at: '2026-12-08T10:00:21.000Z' } });
    expect(late).toBe(next);
    const equal = liveReducer(next, { type: 'ride:updated', event: { rideId: 11, status: 'IN_PROGRESS', version: 9, at: '2026-12-08T10:00:21.000Z' } });
    expect(equal).toBe(next);
  });

  it('holds a ride that left the snapshot as hidden, still dropping its late events', () => {
    const next = liveReducer(loaded(), { type: 'snapshot', snapshot: later(30_000) });
    expect(activeRides(next).map((r) => r.rideId)).toEqual([12]);
    expect(next.rides[11].version).toBe(3);
    expect(liveReducer(next, { type: 'ride:updated', event: { rideId: 11, status: 'ARRIVED', version: 3, at: '2026-12-08T10:00:40.000Z' } })).toBe(next);
  });

  it('shows a held ride again when a newer event arrives for it', () => {
    const next = liveReducer(loaded(), { type: 'snapshot', snapshot: later(30_000) });
    const back = liveReducer(next, { type: 'ride:updated', event: { rideId: 11, status: 'ARRIVED', version: 4, at: '2026-12-08T10:00:40.000Z' } });
    expect(activeRides(back).map((r) => r.rideId)).toEqual([12, 11]);
  });

  it('keeps a ride whose newer event arrived after the snapshot was taken', () => {
    const state = liveReducer(initialLiveState, { type: 'ride:updated', event: { rideId: 50, status: 'REQUESTED', version: 1, at: '2026-12-08T10:00:05.000Z' } });
    const next = liveReducer(state, { type: 'snapshot', snapshot }); // taken at 10:00:00
    expect(activeRides(next).map((r) => r.rideId)).toContain(50);
  });

  it('prunes held rides older than the TTL', () => {
    const done = liveReducer(loaded(), { type: 'ride:updated', event: { rideId: 11, status: 'COMPLETED', version: 9, at: '2026-12-08T10:00:20.000Z' } });
    const fresh = liveReducer(done, { type: 'snapshot', snapshot: later(FINISHED_RIDE_TTL_MS - 60_000) });
    expect(fresh.rides[11]).toBeDefined();
    const old = liveReducer(done, { type: 'snapshot', snapshot: later(FINISHED_RIDE_TTL_MS + 60_000) });
    expect(old.rides[11]).toBeUndefined();
    expect(old.rides[12]).toBeDefined();
  });

  it('prunes by age even when the event time was unreadable', () => {
    const done = liveReducer(loaded(), { type: 'ride:updated', event: { rideId: 11, status: 'CANCELLED', version: 9, at: 'x' } });
    const next = liveReducer(done, { type: 'snapshot', snapshot: later(FINISHED_RIDE_TTL_MS + 60_000) });
    expect(next.rides[11]).toBeUndefined();
  });
});

describe('isStaleDriver', () => {
  const driver = (at: string | null) => ({ driverId: 1, lat: 1, lng: 1, at, vehicleTypes: [], rideId: null });
  const now = Date.parse('2026-12-08T10:10:00.000Z');

  it('is fresh up to the limit and stale after it', () => {
    expect(isStaleDriver(driver(new Date(now - DRIVER_STALE_AFTER_MS).toISOString()), now)).toBe(false);
    expect(isStaleDriver(driver(new Date(now - DRIVER_STALE_AFTER_MS - 1).toISOString()), now)).toBe(true);
  });

  it('treats a position without a time as unknown, and an unreadable time as stale', () => {
    expect(isStaleDriver(driver(null), now)).toBe(false);
    expect(isStaleDriver(driver('garbage'), now)).toBe(true);
  });

  it('honours a custom limit', () => {
    expect(isStaleDriver(driver(new Date(now - 10_000).toISOString()), now, 5_000)).toBe(true);
  });
});

describe('snapshot merge of drivers', () => {
  it('drops a driver that went offline and keeps a newer held position', () => {
    const state = liveReducer(loaded(), { type: 'driver:location', event: { driverId: 5, rideId: 11, lat: 23.9, lng: 90.5, at: '2026-12-08T10:00:05.000Z' } });
    const next = liveReducer(state, { type: 'snapshot', snapshot: { ...snapshot, drivers: [snapshot.drivers[0]] } });
    expect(Object.keys(next.drivers)).toEqual(['5']);
    expect(next.drivers[5].lat).toBe(23.9);
  });
});

describe('details that only the snapshot has', () => {
  const at = '2026-12-08T10:00:05.000Z';
  const needs = (state: LiveState, rideId: number, status: string, version = 9) => needsSnapshot(state, { rideId, status, version, at });

  it('are read for a ride that is first seen in an event, until they are known', () => {
    expect(needs(loaded(), 99, 'ACCEPTED', 1)).toBe(true);
    const seen = liveReducer(loaded(), { type: 'ride:updated', event: { rideId: 99, status: 'REQUESTED', version: 1, at } });
    expect(needs(seen, 99, 'OFFERING', 2)).toBe(true);
    expect(needs(seen, 99, 'REQUESTED', 1)).toBe(false);
    expect(needs(loaded(), 99, 'CANCELLED', 1)).toBe(false);
  });

  it('are read when a ride gets, loses or changes its driver', () => {
    expect(needs(loaded(), 12, 'ACCEPTED')).toBe(true);
    expect(needs(loaded(), 11, 'REQUESTED')).toBe(true);
    const broken = liveReducer(loaded(), { type: 'ride:updated', event: { rideId: 11, status: 'AWAITING_HANDOVER', version: 4, at } });
    expect(needs(broken, 11, 'IN_PROGRESS')).toBe(true);
  });

  it('are not read again when nothing about them changed', () => {
    expect(needs(loaded(), 11, 'ARRIVED')).toBe(false);
    expect(needs(loaded(), 12, 'OFFERING')).toBe(false);
    expect(needs(loaded(), 11, 'COMPLETED')).toBe(false);
    expect(needsSnapshot(loaded(), { rideId: 'x' } as never)).toBe(false);
  });

  it('are shown as "—", not as "Not assigned", while they are missing', () => {
    expect(driverText({ status: 'ACCEPTED', driverId: null, vehicleType: null })).toBe('—');
    expect(driverText({ status: 'REQUESTED', driverId: null, vehicleType: null })).toBe('—');
    expect(driverText({ status: 'ACCEPTED', driverId: null, vehicleType: 'car' })).toBe('—');
    expect(driverText({ status: 'REQUESTED', driverId: null, vehicleType: 'car' })).toBe('Not assigned');
    expect(driverText({ status: 'REQUESTED', driverId: 5, vehicleType: 'car' })).toBe('Not assigned');
    expect(driverText({ status: 'ARRIVED', driverId: 5, vehicleType: 'car' })).toBe('#5');
  });
});
