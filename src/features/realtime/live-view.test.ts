import { describe, expect, it } from 'vitest';
import type { Sos } from '@/features/sos/types';
import type { RideView } from '@/features/trips/types';
import type { StaffFloodReport } from '@/features/zones/types';
import type { LiveDriver, LiveRide } from './live-state';
import { cityText, driverPins, floodPins, liveFiltersToSearch, parseLiveFilters, type Pin, pinsToShow, riderPins, sosPins } from './live-view';

const NOW = Date.parse('2026-12-29T10:00:00Z');
const ago = (seconds: number) => new Date(NOW - seconds * 1000).toISOString();
const driver = (over: Partial<LiveDriver> = {}): LiveDriver => ({ driverId: 6, lat: 23.78, lng: 90.41, at: ago(8), vehicleTypes: ['CAR'], rideId: null, ...over });
const live = (rideId: number, status = 'REQUESTED') => ({ rideId, status }) as LiveRide;

describe('drivers on the map', () => {
  it('are free or on a ride, with the place to read more', () => {
    expect(driverPins([driver()], false, NOW)).toEqual([
      { id: 'driver 6', kind: 'free', lat: 23.78, lng: 90.41, title: 'Driver 6', lines: ['Free. Car', 'Position sent 8 seconds ago'], links: [], silent: false },
    ]);
    const [busy] = driverPins([driver({ rideId: 4, vehicleTypes: ['BIKE', 'CNG'] })], true, NOW);
    expect(busy).toMatchObject({ kind: 'busy', lines: ['On ride 4. Bike, CNG', expect.any(String)] });
    // The page of a driver is for an Admin only.
    expect(busy.links.map(({ href }) => href)).toEqual(['/ops/dispatch?rideId=4', '/ops/drivers/6']);
  });

  it('says when a driver is silent, and leaves out one without a position', () => {
    const [silent, ...others] = driverPins([driver({ at: ago(200) }), driver({ driverId: 7, lat: null, lng: null, at: null })], false, NOW);
    expect(silent).toMatchObject({ silent: true, lines: ['Free. Car', 'Silent, last position 3 minutes ago'] });
    expect(others).toEqual([]);
  });
});

describe('waiting riders on the map', () => {
  const ride = (id: number, ...states: string[]) =>
    ({
      id,
      vehicle_type: 'CAR',
      is_shared: true,
      created_at: ago(420),
      passengers: states.map((status, n) => ({ id: id * 10 + n, status, rider_first_name: 'Nusrat', pickup: { lat: 23.8, lng: 90.4 } })),
    }) as unknown as RideView;

  it('stand at their pickup until a driver takes the ride', () => {
    expect(riderPins([ride(5, 'CONFIRMED')], [live(5)], NOW)).toEqual([
      {
        id: 'rider 50',
        kind: 'rider',
        lat: 23.8,
        lng: 90.4,
        title: 'Nusrat waits for a driver',
        lines: ['Car, shared. Asked 7 minutes ago'],
        links: [{ href: '/ops/dispatch?rideId=5', label: 'Ride 5' }],
      },
    ]);
    // The socket says it first: the list of rides is from before.
    expect(riderPins([ride(5, 'CONFIRMED')], [live(5, 'ACCEPTED')], NOW)).toEqual([]);
    expect(riderPins([ride(5, 'CONFIRMED')], [], NOW)).toEqual([]);
  });

  it('are not those who have cancelled', () => {
    expect(riderPins([ride(5, 'CANCELLED', 'CONFIRMED')], [live(5)], NOW).map(({ id }) => id)).toEqual(['rider 51']);
  });
});

describe('deep water and alerts on the map', () => {
  it('tells a confirmed road from one that nobody has confirmed', () => {
    const report = (id: number, confirmed: boolean, note: string | null) => ({ id, lat: 23.79, lng: 90.4, confirmed, note, created_at: ago(2400) }) as StaffFloodReport;
    const [sure, unsure] = floodPins([report(1, true, 'Road 11, knee deep'), report(3, false, null)], NOW);
    expect(sure).toMatchObject({ kind: 'flood', title: 'Flooded road', lines: ['Road 11, knee deep', 'Reported 40 minutes ago'] });
    expect(unsure).toMatchObject({ kind: 'unsure', title: 'Flooded road, not confirmed', lines: ['Reported 40 minutes ago'] });
  });

  it('shows an alert for 30 minutes, where one was sent from', () => {
    const sos = (id: number, seconds: number, position: Sos['position']) =>
      ({ id, sent_at: ago(seconds), person: { id: 11, full_name: 'Sadia Afrin', role: 'RIDER', phone: '' }, ride: null, position }) as unknown as Sos;
    const place = { lat: 23.78, lng: 90.41, at: ago(40), source: 'SOS' as const };
    expect(sosPins([sos(9, 40, place), sos(8, 1801, place), sos(7, 50, null)], NOW)).toEqual([
      {
        id: 'sos 9',
        kind: 'sos',
        lat: 23.78,
        lng: 90.41,
        title: 'SOS from Sadia Afrin',
        lines: ['Not on a ride', 'Sent 40 seconds ago'],
        links: [{ href: '/ops/sos?alert=9', label: 'Open alert' }],
      },
    ]);
  });
});

describe('the choice of what to show', () => {
  it('one kind of pin or all; flooded roads are also the unconfirmed ones', () => {
    const pins = (['free', 'busy', 'rider', 'flood', 'unsure', 'sos'] as const).map((kind) => ({ kind }) as Pin);
    expect(pinsToShow(pins, undefined)).toHaveLength(6);
    expect(pinsToShow(pins, 'flood').map(({ kind }) => kind)).toEqual(['flood', 'unsure']);
    expect(pinsToShow(pins, 'busy').map(({ kind }) => kind)).toEqual(['busy']);
  });

  it('is kept in the address', () => {
    expect(parseLiveFilters(new URLSearchParams(''))).toEqual({ view: 'map', show: undefined });
    expect(parseLiveFilters(new URLSearchParams('view=list&show=sos'))).toEqual({ view: 'list', show: 'sos' });
    expect(parseLiveFilters(new URLSearchParams('view=globe&show=cats'))).toEqual({ view: 'map', show: undefined });
    expect(liveFiltersToSearch({ view: 'map' })).toBe('');
    expect(liveFiltersToSearch({ view: 'list', show: 'flood' })).toBe('?view=list&show=flood');
  });
});

describe('the line under the heading', () => {
  it('counts the drivers who are heard from', () => {
    expect(cityText([live(1), live(2)], [driver(), driver({ driverId: 7, at: ago(200) })], NOW)).toBe('2 rides and 1 driver in Dhaka right now');
    expect(cityText([], [], NOW)).toBe('0 rides and 0 drivers in Dhaka right now');
  });
});
