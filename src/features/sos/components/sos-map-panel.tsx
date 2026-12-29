'use client';

import { AdvancedMarker, APILoadingStatus, Map as GoogleMap, Pin, useApiLoadingStatus } from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { MapsProvider } from '@/features/geo/components/maps-provider';
import { GOOGLE_MAP_ID, STREET_ZOOM } from '@/features/geo/config';
import { formatDateTime } from '@/lib/format';
import { mapUrl } from '../sos';
import type { Sos } from '../types';

/** Show the alert coordinates on a real map when a location is available. */
export function SosMapPanel({ position }: { position: Sos['position'] }) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-72 bg-slate-100 sm:h-[390px]">
        {position ? (
          <MapsProvider><SosGoogleMap position={position} /></MapsProvider>
        ) : (
          <div className="grid h-full place-items-center px-5 text-center">
            <div className="rounded-xl bg-white px-5 py-4 shadow-sm">
              <MapPin className="mx-auto size-5 text-slate-500" aria-hidden />
              <p className="mt-2 text-sm font-medium text-slate-800">No location was shared</p>
              <p className="mt-1 text-xs text-slate-500">Call the rider to confirm where they are.</p>
            </div>
          </div>
        )}
        {position && <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 text-xs text-slate-600 shadow-sm">{position.source === 'DRIVER_LIVE' ? 'Driver location' : 'SOS location'} · {formatDateTime(position.at)}</div>}
        {position && <a href={mapUrl(position)} target="_blank" rel="noreferrer" aria-label="Open location in Google Maps" className="absolute right-3 bottom-3 rounded-lg bg-white p-2 text-slate-700 shadow-sm hover:text-teal-800"><ExternalLink className="size-4" aria-hidden /></a>}
      </div>
    </Card>
  );
}

function SosGoogleMap({ position }: { position: NonNullable<Sos['position']> }) {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.AUTH_FAILURE) {
    return <Alert tone="error" title="Google Maps could not load">Check that the browser key can use the Maps JavaScript API on this address.</Alert>;
  }
  return (
    <GoogleMap className="h-full w-full" mapId={GOOGLE_MAP_ID} defaultCenter={position} defaultZoom={STREET_ZOOM} disableDefaultUI zoomControl clickableIcons={false}>
      <AdvancedMarker position={position} title="SOS location">
        <Pin background="#0f766e" borderColor="#115e59" glyphColor="#ffffff" />
      </AdvancedMarker>
    </GoogleMap>
  );
}
