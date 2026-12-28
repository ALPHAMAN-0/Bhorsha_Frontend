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

/** Show live map data in the app, with an illustrative map for the offline design preview. */
export function SosMapPanel({ position, visualPreview = false }: { position: Sos['position']; visualPreview?: boolean }) {
  return (
    <Card className="overflow-hidden rounded-2xl">
      <div className="relative h-[330px] bg-slate-100 sm:h-[430px]">
        {position ? (
          visualPreview ? <SosMapSketch /> : <MapsProvider><SosGoogleMap position={position} /></MapsProvider>
        ) : (
          <div className="grid h-full place-items-center px-5 text-center">
            <div className="rounded-xl bg-white px-5 py-4 shadow-sm">
              <MapPin className="mx-auto size-5 text-slate-500" aria-hidden />
              <p className="mt-2 text-sm font-medium text-slate-800">No location was shared</p>
              <p className="mt-1 text-xs text-slate-500">Call the rider to confirm where they are.</p>
            </div>
          </div>
        )}
        {position && <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 text-xs text-slate-600 shadow-sm">{visualPreview ? 'Gulshan 1, moving, updated 3 sec ago' : `${position.source === 'DRIVER_LIVE' ? 'Driver location' : 'SOS location'} · ${formatDateTime(position.at)}`}</div>}
        {position && <a href={mapUrl(position)} target="_blank" rel="noreferrer" aria-label="Open location in Google Maps" className="absolute right-3 bottom-3 rounded-lg bg-white p-2 text-slate-700 shadow-sm hover:text-teal-800"><ExternalLink className="size-4" aria-hidden /></a>}
      </div>
    </Card>
  );
}

function SosMapSketch() {
  return (
    <svg className="h-full w-full" viewBox="0 0 800 520" preserveAspectRatio="none" role="img" aria-label="Schematic map showing an SOS location and ride route">
      <defs>
        <pattern id="city-blocks" width="94" height="90" patternUnits="userSpaceOnUse">
          <rect width="94" height="90" fill="#f2f4ef" />
          <rect x="7" y="7" width="38" height="62" rx="3" fill="#e2e8e2" />
          <rect x="52" y="8" width="32" height="46" rx="3" fill="#e5eae5" />
          <rect x="55" y="59" width="27" height="22" rx="3" fill="#d8e9d2" />
        </pattern>
      </defs>
      <rect width="800" height="520" fill="url(#city-blocks)" />
      <path d="M0 330 C45 310 86 356 132 337 S220 315 268 342 S360 362 408 335 S485 312 540 341 S635 354 680 332 S754 316 800 342 L800 430 C752 410 710 435 661 416 S567 403 523 423 S431 438 380 414 S283 399 237 420 S142 433 95 414 S38 403 0 421Z" fill="#b9dce5" />
      <g fill="none" stroke="#fff0ce" strokeWidth="17"><path d="M150 0V520"/><path d="M350 0V520"/><path d="M584 0V520"/><path d="M0 195H800"/><path d="M0 286H800"/></g>
      <g fill="none" stroke="#e5d5b0" strokeWidth="1.5"><path d="M150 0V520"/><path d="M350 0V520"/><path d="M584 0V520"/><path d="M0 195H800"/><path d="M0 286H800"/></g>
      <path d="M160 175H355V260V438H514" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="10" />
      <path d="M160 175H355V260V438H514" fill="none" stroke="#087e73" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
      <g fontFamily="Arial, sans-serif" fontSize="13" fill="#59656a"><text x="168" y="154">BANANI</text><text x="265" y="247">GULSHAN 2</text><text x="600" y="154">MOHAKHALI</text><text x="662" y="245">TEJGAON</text><text x="170" y="365" fill="#1763ad">Banani Lake</text><text x="610" y="365" fill="#1763ad">Hatirjheel</text></g>
      <g transform="translate(160 175)"><path d="M0 -23C-12 -23 -21 -14 -21 -2C-21 12 0 34 0 34S21 12 21 -2C21 -14 12 -23 0 -23Z" fill="#087e73" stroke="#fff" strokeWidth="3"/><circle cy="-2" r="6" fill="#fff"/></g>
      <g transform="translate(355 260)"><circle r="22" fill="#087e73" opacity=".18"/><rect x="-9" y="-15" width="18" height="30" rx="5" fill="#123e3a" stroke="#fff" strokeWidth="2"/><rect x="-6" y="-9" width="12" height="8" rx="2" fill="#d9f2ed"/><rect x="-6" y="4" width="12" height="7" rx="2" fill="#d9f2ed"/></g>
      <g transform="translate(514 438)"><path d="M0 -23C-12 -23 -21 -14 -21 -2C-21 12 0 34 0 34S21 12 21 -2C21 -14 12 -23 0 -23Z" fill="#111918" stroke="#fff" strokeWidth="3"/><rect x="-5" y="-7" width="10" height="10" rx="2" fill="#fff"/></g>
    </svg>
  );
}

function SosGoogleMap({ position }: { position: NonNullable<Sos['position']> }) {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.AUTH_FAILURE) {
    return <Alert tone="error" title="Google Maps could not load">Check that the browser key can use the Maps JavaScript API on this address.</Alert>;
  }
  return (
    <GoogleMap className="h-full w-full" mapId={GOOGLE_MAP_ID} defaultCenter={position} defaultZoom={STREET_ZOOM} disableDefaultUI zoomControl clickableIcons={false}>
      <AdvancedMarker position={position} title="SOS location"><Pin background="#0f766e" borderColor="#115e59" glyphColor="#ffffff" /></AdvancedMarker>
    </GoogleMap>
  );
}
