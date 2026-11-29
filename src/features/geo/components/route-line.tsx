'use client';

import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { useEffect, useEffectEvent } from 'react';
import type { LatLng } from '@/lib/geo';
import type { RouteSummary } from '../types';

/**
 * Asks the Routes API for the driving route between two points and draws it on
 * the RideMap around it. Every request is billed, so it asks again only when a
 * coordinate changes. onRoute gets the distance and time, or null on failure.
 */
export function RouteLine({
  origin,
  destination,
  onRoute,
}: {
  origin: LatLng;
  destination: LatLng;
  onRoute?: (route: RouteSummary | null) => void;
}) {
  const map = useMap();
  const routesLibrary = useMapsLibrary('routes');
  const report = useEffectEvent((route: RouteSummary | null) => onRoute?.(route));
  const { lat: fromLat, lng: fromLng } = origin;
  const { lat: toLat, lng: toLng } = destination;

  useEffect(() => {
    if (!map || !routesLibrary) return;
    let lines: google.maps.Polyline[] = [];
    let cancelled = false;

    routesLibrary.Route.computeRoutes({
      origin: { lat: fromLat, lng: fromLng },
      destination: { lat: toLat, lng: toLng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    })
      .then(({ routes }) => {
        if (cancelled) return;
        const route = routes?.[0];
        if (!route || route.distanceMeters === undefined) {
          report(null);
          return;
        }
        lines = route.createPolylines({ polylineOptions: { strokeColor: '#0f766e', strokeWeight: 5 } });
        lines.forEach((line) => line.setMap(map));
        if (route.viewport) map.fitBounds(route.viewport, 48);
        report({
          distanceKm: Math.round(route.distanceMeters / 10) / 100,
          durationMin: route.durationMillis == null ? null : Math.round(route.durationMillis / 60_000),
        });
      })
      .catch((error: unknown) => {
        // Usually the Routes API is not enabled for the key; Google's message says which.
        console.error('Google Routes request failed:', error);
        if (!cancelled) report(null);
      });

    return () => {
      cancelled = true;
      lines.forEach((line) => line.setMap(null));
    };
  }, [map, routesLibrary, fromLat, fromLng, toLat, toLng]);

  return null;
}
