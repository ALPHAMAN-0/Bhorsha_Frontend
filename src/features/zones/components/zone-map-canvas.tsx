'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { OSM_OPTIONS, OSM_TILES } from '@/features/geo/open-street-map';
import { removeMap } from '@/features/geo/remove-map';
import { cn } from '@/lib/cn';
import type { LatLng } from '@/lib/geo';
import type { MapShape } from '../zones';

/** The same colours as on the riders' map. */
const COLOR: Record<MapShape['tone'], string> = { ban: '#b45309', water: '#0369a1' };
const DHAKA: [number, number] = [23.7806, 90.407];

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const pair = ({ lat, lng }: LatLng): [number, number] => [lat, lng];

/** What ZoneMap shows. Leaflet needs a browser, so this file is loaded with next/dynamic only. */
export function ZoneMapCanvas({ shapes, onPick }: { shapes: MapShape[]; onPick?: (point: LatLng) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  const leaflet = useRef<L.Map>(null);
  const picking = onPick !== undefined;

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const created = L.map(element, { center: DHAKA, zoom: 12 });
    L.tileLayer(OSM_TILES, OSM_OPTIONS).addTo(created);
    created.on('click', ({ latlng }) => pick.current?.({ lat: round6(latlng.lat), lng: round6(latlng.lng) }));
    const size = new ResizeObserver(() => created.invalidateSize());
    size.observe(element);
    leaflet.current = created;
    return () => {
      size.disconnect();
      removeMap(created);
      leaflet.current = null;
    };
  }, []);

  useEffect(() => {
    // The effect above has just made it.
    const map = leaflet.current;
    if (!map) return;
    const group = L.featureGroup().addTo(map);
    for (const { area, label, tone, unsure } of shapes) {
      const style = { color: COLOR[tone], weight: 2, fillOpacity: 0.18, dashArray: unsure ? '4 5' : undefined };
      const shape = 'corners' in area ? L.polygon(area.corners.map(pair), style) : L.circle(pair(area.center), { ...style, radius: area.radiusM });
      // Dots of a fixed size, so a small area can still be found on a map of the whole city.
      const dots = ('corners' in area ? area.corners : [area.center]).map((point) => L.circleMarker(pair(point), { ...style, radius: 5, fillOpacity: 0.8 }));
      for (const layer of [shape, ...dots]) {
        // People typed these words, and Leaflet reads a string as HTML: it gets a text node.
        const text = document.createElement('span');
        text.textContent = label;
        layer.bindTooltip(text, { sticky: true }).addTo(group);
      }
    }
    const bounds = group.getBounds();
    // While someone is choosing places, the map moves only to show an area that is out of sight.
    // Without animation: Leaflet ignores a move that is asked for while it is still zooming.
    if (bounds.isValid() && !(picking && map.getBounds().contains(bounds))) map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15, animate: false });
    return () => void group.remove();
  }, [shapes, picking]);

  return <div ref={box} className={cn('absolute inset-0', picking && '[&.leaflet-container]:cursor-crosshair')} />;
}
