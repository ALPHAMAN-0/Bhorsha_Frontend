'use client';

import 'leaflet/dist/leaflet.css';
import type * as Leaflet from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import type { LatLng } from '@/lib/geo';
import type { MapShape } from '../zones';

/** The same colours as on the riders' map. */
const COLOR: Record<MapShape['tone'], string> = { ban: '#b45309', water: '#0369a1' };
const DHAKA: [number, number] = [23.7806, 90.407];

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const pair = ({ lat, lng }: LatLng): [number, number] => [lat, lng];

/** Zones and flood reports on a map. With onPick, a click gives the place that was clicked. */
export function ZoneMap({ shapes, onPick, className }: { shapes: MapShape[]; onPick?: (point: LatLng) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  const [ready, setReady] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);
  const picking = onPick !== undefined;

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    let stop = () => {};
    let left = false;
    void import('leaflet').then(({ default: L }) => {
      if (left) return;
      const map = L.map(element, { center: DHAKA, zoom: 12 });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
      map.on('click', ({ latlng }) => pick.current?.({ lat: round6(latlng.lat), lng: round6(latlng.lng) }));
      const size = new ResizeObserver(() => map.invalidateSize());
      size.observe(element);
      stop = () => {
        size.disconnect();
        map.remove();
      };
      setReady({ L, map });
    });
    return () => {
      left = true;
      stop();
      setReady(null);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const { L, map } = ready;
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
  }, [ready, shapes, picking]);

  // "isolate" keeps Leaflet's own layers below the page's header and menus.
  return <div ref={box} className={cn('isolate w-full bg-slate-100', picking && '[&.leaflet-container]:cursor-crosshair', className)} />;
}
