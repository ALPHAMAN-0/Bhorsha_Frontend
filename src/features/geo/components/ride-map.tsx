'use client';

import {
  AdvancedMarker,
  APILoadingStatus,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { useEffect } from 'react';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/cn';
import type { LatLng } from '@/lib/geo';
import { CITY_ZOOM, DHAKA_CENTER, GOOGLE_MAP_ID, STREET_ZOOM } from '../config';
import type { RouteSummary } from '../types';
import { RouteLine } from './route-line';

/**
 * The trip on a Google map: a teal pin for the pickup, a red one for the
 * drop-off, and the road route between them once both are set. Must sit inside
 * a MapsProvider.
 */
export function RideMap({
  pickup,
  dropoff,
  driver,
  onRoute,
  className,
}: {
  pickup?: LatLng | null;
  dropoff?: LatLng | null;
  /** The driver's live position. */
  driver?: LatLng | null;
  onRoute?: (route: RouteSummary | null) => void;
  className?: string;
}) {
  const status = useApiLoadingStatus();

  if (status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <Alert tone="error" title="Google refused the API key">
        Check that the key is right, that billing is on, that Maps JavaScript API is enabled, and that the
        key&apos;s website restrictions include this address. The browser console shows Google&apos;s exact error.
      </Alert>
    );
  }

  return (
    <div className={cn('h-80 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100', className)}>
      <GoogleMap
        mapId={GOOGLE_MAP_ID}
        defaultCenter={pickup ?? DHAKA_CENTER}
        defaultZoom={pickup ? STREET_ZOOM : CITY_ZOOM}
        disableDefaultUI
        zoomControl
        clickableIcons={false}
      >
        {pickup && (
          <AdvancedMarker position={pickup} title="Pickup">
            <Pin background="#0f766e" borderColor="#115e59" glyphColor="#ffffff" />
          </AdvancedMarker>
        )}
        {dropoff && (
          <AdvancedMarker position={dropoff} title="Drop-off">
            <Pin background="#e11d48" borderColor="#9f1239" glyphColor="#ffffff" />
          </AdvancedMarker>
        )}
        {driver && (
          <AdvancedMarker position={driver} title="Your driver" zIndex={1000}>
            <div className="size-5 rounded-full border-4 border-amber-400 bg-slate-900 shadow-md" />
          </AdvancedMarker>
        )}
        <KeepInView pickup={pickup} dropoff={dropoff} />
        {pickup && dropoff && <RouteLine origin={pickup} destination={dropoff} onRoute={onRoute} />}
      </GoogleMap>
    </div>
  );
}

/** Moves the camera when a point changes: to the one point, or to fit both until the route arrives. */
function KeepInView({ pickup, dropoff }: { pickup?: LatLng | null; dropoff?: LatLng | null }) {
  const map = useMap();
  const fromLat = pickup?.lat;
  const fromLng = pickup?.lng;
  const toLat = dropoff?.lat;
  const toLng = dropoff?.lng;

  useEffect(() => {
    if (!map) return;
    const points = [
      fromLat !== undefined && fromLng !== undefined ? { lat: fromLat, lng: fromLng } : null,
      toLat !== undefined && toLng !== undefined ? { lat: toLat, lng: toLng } : null,
    ].filter((point): point is LatLng => point !== null);

    if (points.length === 1) {
      map.panTo(points[0]);
      map.setZoom(STREET_ZOOM);
    } else if (points.length === 2) {
      const bounds = new google.maps.LatLngBounds();
      points.forEach((point) => bounds.extend(point));
      map.fitBounds(bounds, 48);
    }
  }, [map, fromLat, fromLng, toLat, toLng]);

  return null;
}
