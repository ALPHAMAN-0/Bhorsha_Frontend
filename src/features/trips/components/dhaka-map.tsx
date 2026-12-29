'use client';

import 'leaflet/dist/leaflet.css';
import type * as Leaflet from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { removeMap } from '@/features/geo/remove-map';
import { cn } from '@/lib/cn';
import type { LatLngPoint } from '../types';

type MapLayer = 'osm' | 'streets' | 'satellite';

const TILE_LAYERS: Record<MapLayer, { url: string; attr: string; label: string }> = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '&copy; OpenStreetMap contributors',
    label: 'Detailed',
  },
  streets: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri',
    label: 'Streets',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri',
    label: 'Satellite',
  },
};

const DEFAULT_CENTER: [number, number] = [23.7806, 90.407];

/** An area over the roads: a zone some vehicles may not enter, or reported deep water. */
export interface MapArea {
  key: string;
  label: string;
  tone: 'ban' | 'water';
  /** Drawn with a dashed edge: one report, nobody else has confirmed it. */
  unconfirmed?: boolean;
  center?: LatLngPoint;
  radiusM?: number;
  points?: LatLngPoint[];
}

/** The brand colour. Leaflet draws with plain colour values, not with class names. */
const ROUTE_COLOR = '#0b7266';
const NO_AREAS: MapArea[] = [];
const AREA_COLOR: Record<MapArea['tone'], string> = { ban: '#b45309', water: '#0369a1' };

export interface MapFocusRequest {
  target: 'pickup' | 'dropoff' | 'route';
  nonce: number;
}

function round6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

/**
 * Interactive worldwide OpenStreetMap (Leaflet + OSRM driving route).
 * Supports click-to-place & draggable Pickup (A) / Drop-off (B) pins,
 * destination road-map focusing on search, and automatic road routing.
 */
export function DhakaMap({
  pickup,
  dropoff,
  driver,
  areas = NO_AREAS,
  interactive = false,
  focusRequest = null,
  onFocusRequest,
  onPickPoint,
  onDragPin,
  onRoute,
  className,
  hideChrome = false,
}: {
  pickup?: LatLngPoint | null;
  dropoff?: LatLngPoint | null;
  /** The driver's live position. */
  driver?: LatLngPoint | null;
  areas?: MapArea[];
  interactive?: boolean;
  focusRequest?: MapFocusRequest | null;
  onFocusRequest?: (target: 'pickup' | 'dropoff' | 'route') => void;
  onPickPoint?: (point: LatLngPoint) => void;
  onDragPin?: (target: 'pickup' | 'dropoff', point: LatLngPoint) => void;
  onRoute?: (summary: { distanceKm: number; durationMin: number | null }) => void;
  className?: string;
  /** For a small map: no buttons for the map style, the view and the zoom, and no legend. */
  hideChrome?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const leafletRef = useRef<typeof Leaflet | null>(null);
  const layerGroupRef = useRef<Leaflet.LayerGroup | null>(null);
  const driverRef = useRef<Leaflet.Marker | null>(null);
  const tileLayerRef = useRef<Leaflet.TileLayer | null>(null);
  const routeBoundsRef = useRef<Leaflet.LatLngBounds | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapLayer, setMapLayer] = useState<MapLayer>('osm');

  const pickHandlerRef = useRef(onPickPoint);
  const dragHandlerRef = useRef(onDragPin);
  const routeHandlerRef = useRef(onRoute);
  const coordsRef = useRef<{ pickup?: LatLngPoint | null; dropoff?: LatLngPoint | null }>({
    pickup,
    dropoff,
  });
  const focusTargetRef = useRef<MapFocusRequest['target'] | null>(
    focusRequest?.target ?? null,
  );
  const initialCenterRef = useRef<[number, number]>(
    dropoff
      ? [dropoff.lat, dropoff.lng]
      : pickup
        ? [pickup.lat, pickup.lng]
        : DEFAULT_CENTER,
  );

  useEffect(() => {
    pickHandlerRef.current = onPickPoint;
    dragHandlerRef.current = onDragPin;
    routeHandlerRef.current = onRoute;
  }, [onPickPoint, onDragPin, onRoute]);

  useEffect(() => {
    coordsRef.current = { pickup, dropoff };
  }, [pickup, dropoff]);

  useEffect(() => {
    focusTargetRef.current = focusRequest?.target ?? null;
  }, [focusRequest]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    let mapInstance: Leaflet.Map | null = null;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;

      leafletRef.current = L;
      mapInstance = L.map(containerRef.current, {
        center: initialCenterRef.current,
        zoom: 13,
        zoomControl: false,
      });
      // The layer and view buttons are at the top.
      if (!hideChrome) L.control.zoom({ position: 'bottomright' }).addTo(mapInstance);

      const initialTile = TILE_LAYERS.osm;
      tileLayerRef.current = L.tileLayer(initialTile.url, {
        attribution: initialTile.attr,
        maxZoom: 19,
      }).addTo(mapInstance);

      layerGroupRef.current = L.layerGroup().addTo(mapInstance);
      mapRef.current = mapInstance;

      if (interactive) {
        mapInstance.on('click', (e: Leaflet.LeafletMouseEvent) => {
          pickHandlerRef.current?.({
            lat: round6(e.latlng.lat),
            lng: round6(e.latlng.lng),
          });
        });
      }

      window.setTimeout(() => {
        if (!cancelled) {
          mapInstance?.invalidateSize();
        }
      }, 60);
      // The map fills its place on a wide screen: when that place changes, load the missing tiles.
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => mapInstance?.invalidateSize());
        resizeObserver.observe(containerRef.current);
      }

      setMapReady(true);
    }

    void initMap();

    return () => {
      cancelled = true;
      setMapReady(false);
      resizeObserver?.disconnect();
      if (mapInstance) removeMap(mapInstance);
      mapRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
      routeBoundsRef.current = null;
    };
  }, [interactive, hideChrome]);

  // Switch tile provider cleanly (Detailed / Streets / Satellite)
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !L) return;

    tileLayerRef.current?.remove();
    const spec = TILE_LAYERS[mapLayer];
    tileLayerRef.current = L.tileLayer(spec.url, {
      attribution: spec.attr,
      maxZoom: 19,
    }).addTo(map);
  }, [mapReady, mapLayer]);

  const fromLat = pickup?.lat;
  const fromLng = pickup?.lng;
  const toLat = dropoff?.lat;
  const toLng = dropoff?.lng;

  // Render markers and fetch OSRM road route when coordinates change.
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const group = layerGroupRef.current;
    if (!mapReady || !map || !L || !group) return;

    group.clearLayers();
    routeBoundsRef.current = null;

    const pinIcon = (color: string, label: string) =>
      L.divIcon({
        className: 'bhorsha-map-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.38);color:#fff;font-size:12px;font-weight:700;cursor:${interactive ? 'grab' : 'default'};">${label}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

    if (fromLat !== undefined && fromLng !== undefined) {
      const markerA = L.marker([fromLat, fromLng], {
        icon: pinIcon(ROUTE_COLOR, 'A'),
        title: 'Pickup',
        draggable: interactive,
      })
        .bindTooltip(interactive ? 'Pickup (drag to move)' : 'Pickup', {
          direction: 'top',
          offset: [0, -12],
        })
        .addTo(group);

      if (interactive) {
        markerA.on('dragend', () => {
          const pos = markerA.getLatLng();
          dragHandlerRef.current?.('pickup', { lat: round6(pos.lat), lng: round6(pos.lng) });
        });
      }
    }

    if (toLat !== undefined && toLng !== undefined) {
      const markerB = L.marker([toLat, toLng], {
        icon: pinIcon('#e11d48', 'B'),
        title: 'Drop-off',
        draggable: interactive,
      })
        .bindTooltip(interactive ? 'Drop-off (drag to move)' : 'Drop-off', {
          direction: 'top',
          offset: [0, -12],
        })
        .addTo(group);

      if (interactive) {
        markerB.on('dragend', () => {
          const pos = markerB.getLatLng();
          dragHandlerRef.current?.('dropoff', { lat: round6(pos.lat), lng: round6(pos.lng) });
        });
      }
    }

    if (
      fromLat === undefined ||
      fromLng === undefined ||
      toLat === undefined ||
      toLng === undefined
    ) {
      if (toLat !== undefined && toLng !== undefined && (!focusTargetRef.current || focusTargetRef.current === 'dropoff')) {
        map.setView([toLat, toLng], 16);
      } else if (fromLat !== undefined && fromLng !== undefined) {
        map.setView([fromLat, fromLng], 16);
      }
      return;
    }

    const endpointBounds = L.latLngBounds([
      [fromLat, fromLng],
      [toLat, toLng],
    ]);
    routeBoundsRef.current = endpointBounds;

    // On initial load or explicit route view, fit both points cleanly.
    if (!focusTargetRef.current || focusTargetRef.current === 'route') {
      map.fitBounds(endpointBounds, { padding: [40, 40], maxZoom: 16 });
    }

    const controller = new AbortController();

    async function drawRoadRoute() {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error('OSRM failed');
        const json = (await res.json()) as {
          routes?: Array<{
            distance?: number;
            duration?: number;
            geometry?: { coordinates?: Array<[number, number]> };
          }>;
        };
        const route = json.routes?.[0];
        const coords = route?.geometry?.coordinates;
        if (!controller.signal.aborted && coords && coords.length > 1 && L && group && map) {
          const latLngs = coords.map(([lng, lat]) => [lat, lng] as [number, number]);
          // White under the line, so that it stands out from the roads of every map style.
          L.polyline(latLngs, { color: '#ffffff', weight: 10, opacity: 0.9 }).addTo(group);
          const line = L.polyline(latLngs, { color: ROUTE_COLOR, weight: 6, opacity: 1 }).addTo(group);
          const lineBounds = line.getBounds();
          routeBoundsRef.current = lineBounds;

          if (!focusTargetRef.current || focusTargetRef.current === 'route') {
            map.fitBounds(lineBounds, { padding: [40, 40], maxZoom: 16 });
          }

          if (route?.distance !== undefined) {
            routeHandlerRef.current?.({
              distanceKm: Math.max(0.5, Math.round(route.distance / 10) / 100),
              durationMin: route.duration ? Math.max(2, Math.round(route.duration / 60)) : null,
            });
          }
          return;
        }
      } catch {
        // Offline or cross-ocean: draw dashed straight-line preview cleanly.
      }

      if (!controller.signal.aborted && L && group) {
        L.polyline(
          [
            [fromLat!, fromLng!],
            [toLat!, toLng!],
          ],
          { color: ROUTE_COLOR, weight: 4, opacity: 0.7, dashArray: '6 6' },
        ).addTo(group);
      }
    }

    void drawRoadRoute();

    return () => controller.abort();
  }, [mapReady, interactive, fromLat, fromLng, toLat, toLng]);

  // The driver moves every few seconds: move the one marker, and leave the route alone.
  const driverLat = driver?.lat;
  const driverLng = driver?.lng;
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !L) return;
    if (driverLat === undefined || driverLng === undefined) {
      driverRef.current?.remove();
      driverRef.current = null;
      return;
    }
    if (driverRef.current && map.hasLayer(driverRef.current)) {
      driverRef.current.setLatLng([driverLat, driverLng]);
      return;
    }
    driverRef.current = L.marker([driverLat, driverLng], {
      icon: L.divIcon({
        className: 'bhorsha-map-driver',
        html: '<div style="width:20px;height:20px;border-radius:9999px;background:#0f172a;border:4px solid #fbbf24;box-shadow:0 2px 8px rgba(15,23,42,0.45)"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      }),
      title: 'Your driver',
      zIndexOffset: 1000,
    })
      .bindTooltip('Your driver', { direction: 'top', offset: [0, -8] })
      .addTo(map);
  }, [mapReady, driverLat, driverLng]);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !L || areas.length === 0) return;
    const group = L.layerGroup().addTo(map);
    for (const area of areas) {
      const style = { color: AREA_COLOR[area.tone], weight: 2, fillOpacity: 0.18, dashArray: area.unconfirmed ? '4 5' : undefined };
      const shape = area.points
        ? L.polygon(area.points.map((point) => [point.lat, point.lng] as [number, number]), style)
        : area.center && L.circle([area.center.lat, area.center.lng], { ...style, radius: area.radiusM ?? 50 });
      if (!shape) continue;
      // The label holds words people typed. Leaflet reads a string as HTML, so it gets a text node.
      const label = document.createElement('span');
      label.textContent = area.label;
      shape.bindTooltip(label, { sticky: true }).addTo(group);
    }
    return () => void group.remove();
  }, [mapReady, areas]);

  // Camera navigation: flies smoothly only when focusRequest changes or map initializes.
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !L || !focusRequest) return;

    const { pickup: curPickup, dropoff: curDropoff } = coordsRef.current;

    if (focusRequest.target === 'pickup' && curPickup) {
      map.setView([curPickup.lat, curPickup.lng], 16, { animate: true });
    } else if (focusRequest.target === 'dropoff' && curDropoff) {
      map.setView([curDropoff.lat, curDropoff.lng], 16, { animate: true });
    } else if (focusRequest.target === 'route') {
      const targetBounds =
        routeBoundsRef.current ??
        (curPickup && curDropoff
          ? L.latLngBounds([
              [curPickup.lat, curPickup.lng],
              [curDropoff.lat, curDropoff.lng],
            ])
          : null);
      if (targetBounds) {
        map.fitBounds(targetBounds, { padding: [40, 40], maxZoom: 16 });
      }
    }
  }, [mapReady, focusRequest]);

  return (
    <div
      className={cn(
        'relative z-0 w-full overflow-hidden rounded-xl border border-line bg-subtle',
        className ?? 'h-80',
      )}
    >
      <div
        ref={containerRef}
        className={cn('h-full w-full', interactive && 'cursor-crosshair')}
        aria-label="Interactive road map"
      />

      {/* Camera navigation & Map style switcher */}
      {!hideChrome && <div className="absolute top-2.5 right-2.5 z-[400] flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-white/95 p-1 shadow-xs ring-1 ring-slate-200">
          {(['osm', 'streets', 'satellite'] as const).map((layerKey) => (
            <button
              key={layerKey}
              type="button"
              aria-pressed={mapLayer === layerKey}
              onClick={() => setMapLayer(layerKey)}
              className={cn(
                'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                mapLayer === layerKey
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100',
              )}
            >
              {TILE_LAYERS[layerKey].label}
            </button>
          ))}
        </div>

        {onFocusRequest && (
          <div className="flex flex-wrap gap-1 rounded-lg bg-white/95 p-1 shadow-xs ring-1 ring-slate-200">
            {pickup && (
              <button
                type="button"
                onClick={() => onFocusRequest('pickup')}
                className={cn(
                  'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                  focusRequest?.target === 'pickup'
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100',
                )}
              >
                View Pickup (A)
              </button>
            )}
            {dropoff && (
              <button
                type="button"
                onClick={() => onFocusRequest('dropoff')}
                className={cn(
                  'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                  focusRequest?.target === 'dropoff'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100',
                )}
              >
                View Drop-off (B)
              </button>
            )}
            {pickup && dropoff && (
              <button
                type="button"
                onClick={() => onFocusRequest('route')}
                className={cn(
                  'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                  !focusRequest || focusRequest.target === 'route'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-700 hover:bg-slate-100',
                )}
              >
                Full Route
              </button>
            )}
          </div>
        )}
      </div>}

      {!hideChrome && <div className="pointer-events-none absolute bottom-7 left-2.5 z-[400] flex items-center gap-3 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-xs ring-1 ring-slate-200">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full bg-teal-700" aria-hidden />
          Pickup (A)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full bg-rose-600" aria-hidden />
          Drop-off (B)
        </span>
        {driver && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-full bg-slate-900 ring-2 ring-amber-400" aria-hidden />
            Your driver
          </span>
        )}
        {interactive && <span className="text-slate-400 max-sm:hidden">· Click or drag pins</span>}
      </div>}
    </div>
  );
}
