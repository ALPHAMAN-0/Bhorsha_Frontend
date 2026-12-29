'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { CITY_ZOOM, DHAKA_CENTER, STREET_ZOOM } from '@/features/geo/config';
import { OSM_OPTIONS, OSM_TILES } from '@/features/geo/open-street-map';
import { removeMap } from '@/features/geo/remove-map';
import type { Pin, PinKind } from '../live-view';
import { PIN_PICTURE } from './pin-pictures';

/** What lies on the map: the chips above, the legend below. With a card above the legend, a pin needs more room. */
const FREE = { paddingTopLeft: [40, 80], paddingBottomRight: [40, 140] } satisfies L.FitBoundsOptions;
const FREE_BY_CARD = { paddingTopLeft: [40, 120], paddingBottomRight: [40, 270] } satisfies L.FitBoundsOptions;

const icons = new Map<string, L.Icon>();

/** One icon for all pins of a kind. The chosen pin has a ring around it. */
function iconOf(kind: PinKind, chosen: boolean): L.Icon {
  const key = `${kind} ${chosen}`;
  const { src, width, height } = PIN_PICTURE[kind];
  // The tip of the rider's pin is at the place. The other pictures lie around it.
  const y = kind === 'rider' ? height - 3 : height / 2;
  const icon =
    icons.get(key) ??
    L.icon({
      iconUrl: src,
      iconSize: [width, height],
      iconAnchor: [width / 2, y],
      tooltipAnchor: [0, -y],
      className: chosen ? 'rounded-full outline-3 outline-offset-2 outline-focus' : '',
    });
  icons.set(key, icon);
  return icon;
}

/** People typed some of the words, and Leaflet reads a string as HTML: it gets text. */
function words(pin: Pin | undefined): HTMLElement {
  const box = document.createElement('div');
  for (const line of pin ? [pin.title, ...pin.lines] : []) box.appendChild(document.createElement('div')).textContent = line;
  return box;
}

interface Stage {
  map: L.Map;
  markers: Map<string, L.Marker>;
  fitted?: string;
}

/**
 * The pins on OpenStreetMap, which needs no key. Loaded in the browser only (next/dynamic): Leaflet
 * does not run on a server. The keyboard does not reach the pins: the list has the same drivers and rides.
 */
export function LiveMap({
  pins,
  fit,
  chosenId,
  onChoose,
}: {
  pins: Pin[];
  /** Another word moves the map to the pins. Otherwise it stays where the officer has put it. Null: not yet. */
  fit: string | null;
  chosenId: string | null;
  onChoose: (id: string | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage>(null);
  const latest = useRef({ pins, onChoose });

  useEffect(() => {
    latest.current = { pins, onChoose };
  });

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const map = L.map(element, { center: DHAKA_CENTER, zoom: CITY_ZOOM, zoomControl: false });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer(OSM_TILES, OSM_OPTIONS).addTo(map);
    map.on('click', () => latest.current.onChoose(null));
    const size = new ResizeObserver(() => map.invalidateSize());
    size.observe(element);
    stage.current = { map, markers: new Map() };
    return () => {
      size.disconnect();
      removeMap(map);
      stage.current = null;
    };
  }, []);

  useEffect(() => {
    if (!stage.current) return;
    const { map, markers } = stage.current;
    const ids = new Set(pins.map(({ id }) => id));
    for (const [id, marker] of markers) {
      if (ids.has(id)) continue;
      marker.remove();
      markers.delete(id);
    }
    for (const pin of pins) {
      const { id, kind, lat, lng, silent } = pin;
      const icon = iconOf(kind, id === chosenId);
      let marker = markers.get(id);
      if (!marker) {
        marker = L.marker([lat, lng], { icon, alt: pin.title, keyboard: false })
          .on('click', () => latest.current.onChoose(id))
          .bindTooltip(() => words(latest.current.pins.find((one) => one.id === id)), { direction: 'top' })
          .addTo(map);
        markers.set(id, marker);
      }
      if (marker.options.icon !== icon) marker.setIcon(icon);
      marker
        .setLatLng([lat, lng])
        .setOpacity(silent ? 0.5 : 1)
        .setZIndexOffset(id === chosenId ? 2000 : kind === 'sos' ? 1000 : 0);
    }
  }, [pins, chosenId]);

  useEffect(() => {
    const held = stage.current;
    if (!held || fit === null || held.fitted === fit) return;
    const chosen = pins.filter(({ id }) => id === chosenId);
    const places = (chosen.length > 0 ? chosen : pins).map(({ lat, lng }): [number, number] => [lat, lng]);
    if (places.length === 0) return;
    held.fitted = fit;
    held.map.fitBounds(places, { ...FREE, maxZoom: STREET_ZOOM, animate: false });
  }, [pins, fit, chosenId]);

  useEffect(() => {
    const marker = chosenId && stage.current?.markers.get(chosenId);
    if (marker) stage.current?.map.panInside(marker.getLatLng(), FREE_BY_CARD);
  }, [chosenId]);

  // "isolate" keeps Leaflet's own layers below what lies on the map.
  return <div ref={box} role="region" aria-label="Map" className="absolute inset-0 isolate bg-subtle [&.leaflet-container]:font-sans" />;
}
