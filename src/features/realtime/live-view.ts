import { VEHICLE_LABEL, type VehicleType } from '@/features/fleet/types';
import { ago, ALERT_MS, rideText } from '@/features/sos/sos';
import type { Sos } from '@/features/sos/types';
import type { RideView } from '@/features/trips/types';
import type { StaffFloodReport } from '@/features/zones/types';
import { humanize } from '@/lib/format';
import type { LatLng } from '@/lib/geo';
import { oneOf, type ParamSource, toSearch } from '@/lib/query-params';
import { hasPosition, isStaleDriver, type LiveDriver, type LiveRide, waitsForDriver } from './live-state';

/** What the live map shows and says. Without a map or a browser, so it is tested as plain functions. */

export const VIEWS = ['map', 'list'] as const;
export const SHOWS = ['free', 'busy', 'sos', 'flood'] as const;
export type Show = (typeof SHOWS)[number];

export interface LiveFilters {
  view: (typeof VIEWS)[number];
  /** One kind of pin. Not set: all of them. */
  show?: Show;
}

export const parseLiveFilters = (params: ParamSource): LiveFilters => ({
  view: oneOf(params.get('view'), VIEWS) ?? 'map',
  show: oneOf(params.get('show'), SHOWS),
});

export const liveFiltersToSearch = ({ view, show }: LiveFilters): string => toSearch({ view: view === 'map' ? undefined : view, show });

/** `unsure` is a flood report that nobody has confirmed. */
export type PinKind = 'free' | 'busy' | 'rider' | 'flood' | 'unsure' | 'sos';

export interface Pin extends LatLng {
  /** The same as long as it is the same thing, also when that moves. */
  id: string;
  kind: PinKind;
  title: string;
  lines: string[];
  links: Array<{ href: string; label: string }>;
  /** A driver who is silent: the place may be an old one. */
  silent?: boolean;
}

export const driverPinId = (driverId: number) => `driver ${driverId}`;
const rideLink = (rideId: number) => ({ href: `/ops/dispatch?rideId=${rideId}`, label: `Ride ${rideId}` });

/** "Car, Bike": as the rest of the console writes them. */
export const vehicleNames = (types: string[]): string => types.map((type) => VEHICLE_LABEL[type.toUpperCase() as VehicleType] ?? humanize(type)).join(', ');

/** The page of a driver is for an Admin only. */
export const driverPins = (drivers: LiveDriver[], admin: boolean, now: number): Pin[] =>
  drivers.filter(hasPosition).map((driver) => {
    const { driverId, lat, lng, at, rideId } = driver;
    const silent = isStaleDriver(driver, now);
    const doing = rideId === null ? 'Free' : `On ride ${rideId}`;
    return {
      id: driverPinId(driverId),
      kind: rideId === null ? 'free' : 'busy',
      lat,
      lng,
      title: `Driver ${driverId}`,
      lines: [[doing, vehicleNames(driver.vehicleTypes)].filter(Boolean).join('. '), ...(at ? [`${silent ? 'Silent, last position' : 'Position sent'} ${ago(at, now)}`] : [])],
      links: [...(rideId === null ? [] : [rideLink(rideId)]), ...(admin ? [{ href: `/ops/drivers/${driverId}`, label: 'Driver details' }] : [])],
      silent,
    };
  });

/** `live` says who still waits: it changes at once, the list of rides only when it is read again. */
export function riderPins(rides: RideView[], live: LiveRide[], now: number): Pin[] {
  const waiting = new Set(live.filter(waitsForDriver).map(({ rideId }) => rideId));
  return rides
    .filter(({ id }) => waiting.has(id))
    .flatMap((ride) =>
      ride.passengers.flatMap(({ id, status, pickup, rider_first_name: name }): Pin[] =>
        status === 'CONFIRMED' && pickup
          ? [
              {
                id: `rider ${id}`,
                kind: 'rider',
                ...pickup,
                title: `${name ?? 'A rider'} waits for a driver`,
                lines: [`${vehicleNames([ride.vehicle_type])}${ride.is_shared ? ', shared' : ''}. Asked ${ago(ride.created_at, now)}`],
                links: [rideLink(ride.id)],
              },
            ]
          : [],
      ),
    );
}

export const floodPins = (reports: StaffFloodReport[], now: number): Pin[] =>
  reports.map(({ id, lat, lng, confirmed, note, created_at }) => ({
    id: `flood ${id}`,
    kind: confirmed ? 'flood' : 'unsure',
    lat,
    lng,
    title: confirmed ? 'Flooded road' : 'Flooded road, not confirmed',
    lines: [...(note ? [note] : []), `Reported ${ago(created_at, now)}`],
    links: [{ href: '/ops/floods', label: 'Flood reports' }],
  }));

/** As long as an alert is on every page, also when this officer has seen it. */
export const sosPins = (items: Sos[], now: number): Pin[] =>
  items.flatMap((sos): Pin[] =>
    sos.position && now - Date.parse(sos.sent_at) < ALERT_MS
      ? [
          {
            id: `sos ${sos.id}`,
            kind: 'sos',
            lat: sos.position.lat,
            lng: sos.position.lng,
            title: `SOS from ${sos.person.full_name}`,
            lines: [rideText(sos), `Sent ${ago(sos.sent_at, now)}`],
            links: [{ href: `/ops/sos?alert=${sos.id}`, label: 'Open alert' }],
          },
        ]
      : [],
  );

export const pinsToShow = (pins: Pin[], show: Show | undefined): Pin[] =>
  show ? pins.filter(({ kind }) => kind === show || (show === 'flood' && kind === 'unsure')) : pins;

const count = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;

/** The line under the heading. A driver who is silent may be offline, and is not counted. */
export const cityText = (rides: LiveRide[], drivers: LiveDriver[], now: number): string =>
  `${count(rides.length, 'ride')} and ${count(drivers.filter((driver) => !isStaleDriver(driver, now)).length, 'driver')} in Dhaka right now`;
