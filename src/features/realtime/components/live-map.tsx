'use client';

import { AdvancedMarker, APILoadingStatus, Map as GoogleMap, Pin, useApiLoadingStatus, useMap } from '@vis.gl/react-google-maps';
import { useEffect } from 'react';
import { Alert } from '@/components/ui/alert';
import { CITY_ZOOM, DHAKA_CENTER, GOOGLE_MAP_ID } from '@/features/geo/config';
import { MapsProvider } from '@/features/geo/components/maps-provider';
import { hasPosition, isStaleDriver, type LiveDriver } from '../live-state';

/** Online drivers as pins: teal when free, violet on a ride, grey when silent for minutes, red ring when selected. Marker positions follow driver:location. */
export function LiveMap({
  drivers,
  nowMs,
  selectedId,
  onSelect,
}: {
  drivers: LiveDriver[];
  nowMs: number;
  selectedId: number | null;
  onSelect: (driverId: number) => void;
}) {
  return (
    <MapsProvider>
      <MapBody drivers={drivers} nowMs={nowMs} selectedId={selectedId} onSelect={onSelect} />
    </MapsProvider>
  );
}

function MapBody({ drivers, nowMs, selectedId, onSelect }: { drivers: LiveDriver[]; nowMs: number; selectedId: number | null; onSelect: (id: number) => void }) {
  const status = useApiLoadingStatus();
  const positioned = drivers.filter(hasPosition);

  if (status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <Alert tone="error" title="Google refused the API key">
        The table below still shows every driver. Check the key, billing and the key&apos;s website restrictions.
      </Alert>
    );
  }

  return (
    <div className="h-[28rem] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <GoogleMap mapId={GOOGLE_MAP_ID} defaultCenter={DHAKA_CENTER} defaultZoom={CITY_ZOOM} disableDefaultUI zoomControl clickableIcons={false}>
        {positioned.map((driver) => {
          const selected = driver.driverId === selectedId;
          const onRide = driver.rideId !== null;
          const stale = isStaleDriver(driver, nowMs);
          return (
            <AdvancedMarker
              key={driver.driverId}
              position={{ lat: driver.lat, lng: driver.lng }}
              title={`Driver ${driver.driverId}${onRide ? ` on ride ${driver.rideId}` : ' (free)'}${stale ? ', no recent position' : ''}`}
              zIndex={selected ? 10 : 1}
              onClick={() => onSelect(driver.driverId)}
            >
              <Pin
                background={stale ? '#94a3b8' : onRide ? '#7c3aed' : '#0f766e'}
                borderColor={selected ? '#be123c' : stale ? '#64748b' : onRide ? '#5b21b6' : '#115e59'}
                glyphColor="#ffffff"
                scale={selected ? 1.4 : 1}
              />
            </AdvancedMarker>
          );
        })}
        <PanToSelected driver={positioned.find((driver) => driver.driverId === selectedId)} />
      </GoogleMap>
    </div>
  );
}

/** Moves the camera when another driver is chosen (not on every location update, so the map stays where you put it). */
function PanToSelected({ driver }: { driver?: LiveDriver & { lat: number; lng: number } }) {
  const map = useMap();
  const id = driver?.driverId;
  const lat = driver?.lat;
  const lng = driver?.lng;
  useEffect(() => {
    if (map && id !== undefined && lat !== undefined && lng !== undefined) map.panTo({ lat, lng });
    // Only a new selection pans.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, id]);
  return null;
}
