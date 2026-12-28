'use client';

import 'leaflet/dist/leaflet.css';
import type * as Leaflet from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import type { Stop } from '@/lib/rides';
import type { JoinRequest, Point } from '@/lib/types';
import { Icon } from './Icon';

/**
 * OpenStreetMap's own tiles, as in the web app: no key and no bill, for light use only
 * (operations.osmfoundation.org/policies/tiles). CARTO's lighter map asks for a key now.
 */
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const CREDIT =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const DHAKA: Point = { lat: 23.7806, lng: 90.407 };
const CITY_ZOOM = 12;
const STREET_ZOOM = 16;
/** A drop-off is known only to about 1 km until the driver accepts. */
const AREA_METRES = 750;

const CAR = `<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
  <circle cx="22" cy="22" r="22" fill="#0b7266" fill-opacity=".2"/>
  <rect x="12" y="3" width="20" height="38" rx="7" fill="#131a1a" stroke="#fff" stroke-width="2"/>
  <rect x="15" y="11" width="14" height="7" rx="2" fill="#a9ded4"/>
  <rect x="16" y="30" width="12" height="5" rx="2" fill="#a9ded4"/>
</svg>`;

const PIN = {
  pickup: `<svg viewBox="0 0 36 46" width="36" height="46" aria-hidden="true">
  <path d="M18 1a17 17 0 0 1 17 17c0 11-11 18-17 27C12 36 1 29 1 18A17 17 0 0 1 18 1Z" fill="#c96a08" stroke="#fff" stroke-width="2"/>
  <circle cx="18" cy="13" r="4.5" fill="#fff"/><path d="M9.5 25a8.5 7 0 0 1 17 0Z" fill="#fff"/>
</svg>`,
  drop: `<svg viewBox="0 0 36 46" width="36" height="46" aria-hidden="true">
  <path d="M18 1a17 17 0 0 1 17 17c0 11-11 18-17 27C12 36 1 29 1 18A17 17 0 0 1 18 1Z" fill="#131a1a" stroke="#fff" stroke-width="2"/>
  <rect x="12" y="12" width="12" height="12" rx="2.5" fill="#fff"/>
</svg>`,
};

/** What the card of an offer or a join request leaves of the screen for the map. */
const LEFT_BY_CARD = 0.4;

const NO_STOPS: never[] = [];

interface Shown {
  leaflet: typeof Leaflet;
  map: Leaflet.Map;
}

function pinsOf(key: string): { kind: Stop['kind']; at: [number, number] }[] {
  return key
    ? key.split(';').map((pin) => {
        const [kind, lat, lng] = pin.split(',');
        return { kind: kind as Stop['kind'], at: [Number(lat), Number(lng)] };
      })
    : [];
}

/**
 * Where the driver is. The map follows them until they drag it; the round button follows again.
 * While a ride is offered it shows the area of the drop-off too, while a rider asks to join their
 * pickup, and on a ride the next stop.
 */
export function DriverMap({
  point,
  area = null,
  asking,
  stop = null,
  later = NO_STOPS,
}: {
  point: Point | null;
  area?: Point | null;
  asking?: Pick<JoinRequest, 'pickup' | 'match'>;
  stop?: Omit<Stop, 'passenger'> | null;
  /** On a shared ride: the stops after the next one. */
  later?: Pick<Stop, 'kind' | 'point'>[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const car = useRef<Leaflet.Marker | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [following, setFollowing] = useState(true);
  /** The map is shorter on a ride: what it shows is fitted again. */
  const [height, setHeight] = useState(0);

  // Leaflet needs a browser, so it is not part of the page that the build writes.
  useEffect(() => {
    let map: Leaflet.Map | null = null;
    let resized: ResizeObserver | null = null;
    let gone = false;
    void import('leaflet').then((leaflet) => {
      if (gone || !box.current) {
        return;
      }
      map = leaflet.map(box.current, {
        center: DHAKA,
        zoom: CITY_ZOOM,
        zoomControl: false,
        scrollWheelZoom: false,
        inertia: false, // a quick flick would throw the map past its loaded tiles
      });
      map.attributionControl.setPosition('bottomleft').setPrefix(false);
      leaflet.tileLayer(TILES, { attribution: CREDIT, maxZoom: 19 }).addTo(map);
      map.on('dragstart', () => setFollowing(false));
      // The map is taller while online. Leaflet only notices when the window changes.
      const made = map;
      resized = new ResizeObserver(() => {
        made.invalidateSize();
        setHeight(made.getSize().y);
      });
      resized.observe(box.current);
      setShown({ leaflet, map });
    });
    return () => {
      gone = true;
      resized?.disconnect();
      map?.remove();
      car.current = null;
    };
  }, []);

  const lat = point?.lat;
  const lng = point?.lng;
  useEffect(() => {
    if (!shown || lat === undefined || lng === undefined) {
      return;
    }
    const { leaflet, map } = shown;
    if (car.current) {
      car.current.setLatLng([lat, lng]);
    } else {
      car.current = leaflet
        .marker([lat, lng], {
          icon: leaflet.divIcon({
            html: CAR,
            className: '',
            iconSize: [44, 44],
          }),
          interactive: false,
          keyboard: false,
        })
        .addTo(map);
    }
  }, [shown, lat, lng]);

  useEffect(() => {
    if (!shown || !area) {
      return;
    }
    const circle = shown.leaflet
      .circle([area.lat, area.lng], {
        radius: AREA_METRES,
        color: '#131a1a',
        weight: 2,
        dashArray: '6 6',
        fillOpacity: 0.12,
        interactive: false,
      })
      .addTo(shown.map);
    return () => {
      circle.remove();
    };
  }, [shown, area]);

  // The ride is read again every few seconds: compare the place, not the object.
  const stopKind = stop?.kind;
  const isHere = stop?.isHere;
  const stopLat = stop?.point.lat;
  const stopLng = stop?.point.lng;
  useEffect(() => {
    if (!shown || !stopKind || stopLat === undefined || stopLng === undefined) {
      return;
    }
    const pin = shown.leaflet
      .marker([stopLat, stopLng], {
        icon: shown.leaflet.divIcon({
          html: PIN[stopKind],
          className: '',
          iconSize: [36, 46],
          iconAnchor: [18, 45],
        }),
        interactive: false,
        keyboard: false,
      })
      .addTo(shown.map);
    setFollowing(true); // a new stop: show the way there
    return () => {
      pin.remove();
    };
  }, [shown, stopKind, stopLat, stopLng]);

  const askLat = asking?.pickup.lat;
  const askLng = asking?.pickup.lng;
  const addedMinutes = asking?.match?.added_minutes;
  useEffect(() => {
    if (!shown || askLat === undefined || askLng === undefined) {
      return;
    }
    const label =
      addedMinutes === undefined
        ? ''
        : `<span class="added">+${addedMinutes} min</span>`;
    const pin = shown.leaflet
      .marker([askLat, askLng], {
        icon: shown.leaflet.divIcon({
          html: PIN.pickup + label,
          className: 'asking-pin',
          iconSize: [36, 46],
          iconAnchor: [18, 45],
        }),
        interactive: false,
        keyboard: false,
        zIndexOffset: 1000,
      })
      .addTo(shown.map);
    return () => {
      pin.remove();
    };
  }, [shown, askLat, askLng, addedMinutes]);

  // As text: the ride is read again every few seconds, mostly with the same stops.
  const laterKey = later
    .map((s) => [s.kind, s.point.lat, s.point.lng].join())
    .join(';');
  useEffect(() => {
    if (!shown || !laterKey) {
      return;
    }
    const pins = pinsOf(laterKey).map(({ kind, at }) =>
      shown.leaflet
        .marker(at, {
          icon: shown.leaflet.divIcon({
            html: PIN[kind],
            className: 'later-pin',
            iconSize: [36, 46],
            iconAnchor: [18, 45],
          }),
          interactive: false,
          keyboard: false,
          zIndexOffset: -1000, // the next stop lies on top
        })
        .addTo(shown.map),
    );
    return () => pins.forEach((pin) => pin.remove());
  }, [shown, laterKey]);

  // What the map shows: the offer's area, the way to the stop, or only the driver.
  useEffect(() => {
    const isAsked = askLat !== undefined && askLng !== undefined;
    if (!shown || (!following && !area && !isAsked)) {
      return;
    }
    const { leaflet, map } = shown;
    const here =
      lat === undefined || lng === undefined ? null : leaflet.latLng(lat, lng);
    if (area) {
      const bounds = leaflet
        .latLng(area.lat, area.lng)
        .toBounds(2 * AREA_METRES);
      // The driver's name is over the top of the map, the offer over the lower half.
      map.fitBounds(here ? bounds.extend(here) : bounds, {
        paddingTopLeft: [32, 88],
        paddingBottomRight: [32, map.getSize().y * 0.45],
        maxZoom: STREET_ZOOM,
        animate: false, // seconds count: show it at once
      });
    } else if (isAsked) {
      const there = leaflet.latLng(askLat, askLng);
      const covered = map.getSize().y - window.innerHeight * LEFT_BY_CARD;
      map.fitBounds(leaflet.latLngBounds(there, here ?? there), {
        paddingTopLeft: [40, 148],
        paddingBottomRight: [96, Math.max(24, covered)], // right: the added minutes
        maxZoom: STREET_ZOOM,
        animate: false,
      });
    } else if (stopLat !== undefined && stopLng !== undefined) {
      const there = leaflet.latLng(stopLat, stopLng);
      if (isHere) {
        map.setView(there, STREET_ZOOM, { animate: false });
        return;
      }
      // Below: the link to directions.
      const bounds = leaflet.latLngBounds(there, here ?? there);
      pinsOf(laterKey).forEach(({ at }) => bounds.extend(at));
      map.fitBounds(bounds, {
        paddingTopLeft: [40, 124],
        paddingBottomRight: [40, 140],
        maxZoom: STREET_ZOOM,
        animate: false,
      });
    } else if (here) {
      map.setView(here, Math.max(map.getZoom(), STREET_ZOOM), {
        animate: false,
      });
    }
  }, [
    shown,
    height,
    lat,
    lng,
    following,
    area,
    askLat,
    askLng,
    isHere,
    stopLat,
    stopLng,
    laterKey,
  ]);

  return (
    <div className="map">
      <div ref={box} className="map-box" role="region" aria-label="Map" />
      {point && !following && (
        <button
          type="button"
          className="round"
          aria-label={stop ? 'Show the way' : 'Show where I am'}
          onClick={() => setFollowing(true)}
        >
          <Icon name="target" />
        </button>
      )}
    </div>
  );
}
