'use client';

import { ArrowLeftRight, LocateFixed, MapPin, Navigation } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/field';
import { GOOGLE_MAPS_API_KEY } from '@/features/geo/config';
import { MapsProvider } from '@/features/geo/components/maps-provider';
import { PlaceSearch } from '@/features/geo/components/place-search';
import { RideMap } from '@/features/geo/components/ride-map';
import type { RouteSummary } from '@/features/geo/types';
import { useMapAreas } from '@/features/flood/hooks';
import { cn } from '@/lib/cn';
import { formatKm } from '@/lib/format';
import { currentPositionDetailed, distanceKm, type Place } from '@/lib/geo';
import { reverseGeocode } from '../geocoding';
import type { LatLngPoint } from '../types';
import { DhakaMap, type MapFocusRequest } from './dhaka-map';
import { PlaceAutocompleteInput } from './place-autocomplete-input';

export interface TripSelection {
  pickup: Place | null;
  dropoff: Place | null;
  distanceKm: number;
  durationMin: number | null;
  source: 'google-routes' | 'osrm-road' | 'straight-line';
}

function estimateDrivingMin(km: number): number {
  return Math.max(4, Math.round((km / 18) * 60));
}

/** A trip between two places, as long as the straight line until the map knows the road. */
export function selectionOf(pickup: Place | null, dropoff: Place | null): TripSelection {
  const straight = pickup && dropoff ? distanceKm(pickup, dropoff) : 0;
  const km = straight > 0 ? Math.max(0.5, straight) : 0;
  return { pickup, dropoff, distanceKm: km, durationMin: km > 0 ? estimateDrivingMin(km) : null, source: 'straight-line' };
}

/** Whether both ends are the same spot, about 10 m apart at most. */
export function isSamePlace({ pickup, dropoff }: Pick<TripSelection, 'pickup' | 'dropoff'>): boolean {
  return Boolean(pickup && dropoff && Math.abs(pickup.lat - dropoff.lat) < 0.0001 && Math.abs(pickup.lng - dropoff.lng) < 0.0001);
}

function SwapEndpointsButton({
  disabled,
  onClick,
}: {
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="Swap pickup and drop-off"
      title="Swap pickup and drop-off"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-10 shrink-0 items-center justify-center justify-self-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-xs transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-40 sm:mt-[26px]"
    >
      <ArrowLeftRight className="size-4 rotate-90 transition-transform sm:rotate-0" aria-hidden />
    </button>
  );
}

function GoogleRoutePicker({
  pickup,
  dropoff,
  onPickup,
  onDropoff,
  onSwap,
  onRoute,
  disabled = false,
}: {
  pickup: Place | null;
  dropoff: Place | null;
  onPickup: (place: Place) => void;
  onDropoff: (place: Place) => void;
  onSwap: () => void;
  onRoute: (summary: RouteSummary | null) => void;
  disabled?: boolean;
}) {
  return (
    <MapsProvider>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-start">
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">Pickup</span>
            <PlaceSearch placeholder={pickup?.label || 'Where are you?'} onSelect={onPickup} />
          </div>
          <SwapEndpointsButton disabled={disabled || (!pickup && !dropoff)} onClick={onSwap} />
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">Drop-off</span>
            <PlaceSearch placeholder={dropoff?.label || 'Where to?'} onSelect={onDropoff} />
          </div>
        </div>
        {dropoff && <RideMap pickup={pickup} dropoff={dropoff} onRoute={onRoute} className="h-80" />}
      </div>
    </MapsProvider>
  );
}

/**
 * Where a trip starts and ends.
 * - Reads the rider's position for the pickup when it opens
 * - Both ends can be searched, tapped on the map, or dragged there
 */
export function LocationPicker({
  selection,
  onChange,
  disabled = false,
  autoLocatePickup = true,
  minimal = false,
}: {
  selection: TripSelection;
  onChange: (next: TripSelection) => void;
  disabled?: boolean;
  autoLocatePickup?: boolean;
  /**
   * Only the map, as high as its place, with a button for the current location. The page has its own
   * search fields. A tap sets the pickup while there is none, and the drop-off from then on.
   */
  minimal?: boolean;
}) {
  const [locating, setLocating] = useState(false);
  const [pickupPlaceholder, setPickupPlaceholder] = useState('Current location or search pickup...');
  const [mapTarget, setMapTarget] = useState<'pickup' | 'dropoff'>(selection.pickup ? 'dropoff' : 'pickup');
  const [focusRequest, setFocusRequest] = useState<MapFocusRequest | null>(null);

  const selectionRef = useRef(selection);
  const onChangeRef = useRef(onChange);
  const reverseCtrlRef = useRef<{ pickup?: AbortController; dropoff?: AbortController }>({});
  const hasMapsKey = Boolean(GOOGLE_MAPS_API_KEY);
  const areas = useMapAreas(selection.pickup);

  useEffect(() => {
    selectionRef.current = selection;
  }, [selection]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  function requestFocus(target: 'pickup' | 'dropoff' | 'route') {
    setFocusRequest((prev) => ({ target, nonce: (prev?.nonce ?? 0) + 1 }));
  }

  /** The ref first: the name of a pin or the road distance can come before the page has drawn again. */
  function change(next: TripSelection) {
    selectionRef.current = next;
    onChangeRef.current(next);
  }

  function updateEndpoints(pickup: Place | null, dropoff: Place | null) {
    change(selectionOf(pickup, dropoff));
  }

  function handleSearchSelect(target: 'pickup' | 'dropoff', place: Place) {
    if (target === 'pickup') {
      setMapTarget(selectionRef.current.dropoff ? 'pickup' : 'dropoff');
      requestFocus('pickup');
      updateEndpoints(place, selectionRef.current.dropoff);
    } else {
      // Once drop-off is chosen, reveal the map focused on drop-off; if pickup is still empty, guide user to place pin A.
      const nextTarget = selectionRef.current.pickup ? 'dropoff' : 'pickup';
      setMapTarget(nextTarget);
      requestFocus('dropoff');
      updateEndpoints(selectionRef.current.pickup, place);
    }
  }

  function handleRouteSummary(
    summary: RouteSummary | null,
    source: 'google-routes' | 'osrm-road',
  ) {
    if (!summary) return;
    const latest = selectionRef.current;
    if (!latest.pickup || !latest.dropoff) return;
    const nextKm = Math.max(0.5, summary.distanceKm);
    if (
      Math.abs(nextKm - latest.distanceKm) < 0.01 &&
      latest.durationMin === summary.durationMin &&
      latest.source === source
    ) {
      return;
    }
    change({ ...latest, distanceKm: nextKm, durationMin: summary.durationMin, source });
  }

  async function setPinWithReverseGeocode(target: 'pickup' | 'dropoff', coords: LatLngPoint) {
    if (disabled) return;
    reverseCtrlRef.current[target]?.abort();
    const ctrl = new AbortController();
    reverseCtrlRef.current[target] = ctrl;

    const tempLabel = `${target === 'pickup' ? 'Pickup' : 'Drop-off'} pin (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;
    const initialPlace: Place = { label: tempLabel, lat: coords.lat, lng: coords.lng };
    const current = selectionRef.current;

    if (target === 'pickup') {
      updateEndpoints(initialPlace, current.dropoff);
    } else {
      updateEndpoints(current.pickup, initialPlace);
    }

    const resolvedName = await reverseGeocode(coords, ctrl.signal);
    if (ctrl.signal.aborted) return;

    const latest = selectionRef.current;
    const activePin = target === 'pickup' ? latest.pickup : latest.dropoff;
    if (
      activePin &&
      Math.abs(activePin.lat - coords.lat) < 0.0001 &&
      Math.abs(activePin.lng - coords.lng) < 0.0001
    ) {
      const updatedPlace: Place = { label: resolvedName, lat: coords.lat, lng: coords.lng };
      change({
        ...latest,
        pickup: target === 'pickup' ? updatedPlace : latest.pickup,
        dropoff: target === 'dropoff' ? updatedPlace : latest.dropoff,
      });
    }
  }

  async function detectCurrentLocation(isAuto = false) {
    if (disabled) return;
    if (isAuto && selectionRef.current.pickup !== null) return;
    setLocating(true);
    if (!isAuto) {
      setPickupPlaceholder('Current location or search pickup...');
    }
    const result = await currentPositionDetailed();
    setLocating(false);
    if (!result.ok) {
      if (!isAuto) {
        setPickupPlaceholder(
          result.reason === 'denied' || result.reason === 'os-denied'
            ? 'Location is blocked: type your pickup'
            : 'Location not found: type your pickup',
        );
      }
      return;
    }
    if (isAuto && selectionRef.current.pickup !== null) return;
    setPickupPlaceholder('Current location or search pickup...');
    if (selectionRef.current.dropoff) {
      setMapTarget('pickup');
      requestFocus('pickup');
    } else {
      setMapTarget('dropoff');
    }
    await setPinWithReverseGeocode('pickup', result.coords);
  }

  // Always attempt to auto-populate Pickup with the rider's live device location on load.
  useEffect(() => {
    if (!autoLocatePickup || disabled || selectionRef.current.pickup !== null) return;
    const timer = window.setTimeout(() => {
      void detectCurrentLocation(true);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLocatePickup, disabled]);

  function swapEndpoints() {
    if (disabled) return;
    const { pickup, dropoff } = selectionRef.current;
    if (!pickup && !dropoff) return;
    updateEndpoints(dropoff, pickup);
    if (pickup && dropoff) {
      requestFocus('route');
    } else if (pickup) {
      requestFocus('dropoff');
    } else if (dropoff) {
      requestFocus('pickup');
    }
  }

  if (minimal) {
    return (
      <div className="relative h-full min-h-72">
        <DhakaMap
          pickup={selection.pickup}
          dropoff={selection.dropoff}
          areas={areas}
          interactive={!disabled}
          hideChrome
          onPickPoint={(coords) => void setPinWithReverseGeocode(selectionRef.current.pickup ? 'dropoff' : 'pickup', coords)}
          onDragPin={(target, coords) => void setPinWithReverseGeocode(target, coords)}
          onRoute={(summary) => handleRouteSummary(summary, 'osrm-road')}
          className="h-full min-h-72"
        />
        <p className="pointer-events-none absolute top-3 left-3 z-[400] rounded-full bg-white/95 px-3 py-1.5 text-note font-semibold text-ink-soft shadow-float">
          {!selection.pickup
            ? 'Tap the map to set your pickup (A)'
            : !selection.dropoff
              ? 'Tap the map to set where you go (B)'
              : 'Drag a pin to move it'}
        </p>
        <button
          type="button"
          aria-label="Use my current location as the pickup"
          title="Use my current location as the pickup"
          disabled={disabled || locating}
          onClick={() => void detectCurrentLocation(false)}
          className="absolute right-3 bottom-7 z-[400] grid size-11 place-items-center rounded-full bg-white text-brand shadow-float transition-colors hover:bg-brand-pale focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
        >
          <LocateFixed className={cn('size-5', locating && 'animate-pulse')} aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {hasMapsKey ? (
        <GoogleRoutePicker
          pickup={selection.pickup}
          dropoff={selection.dropoff}
          disabled={disabled}
          onPickup={(p) => updateEndpoints(p, selection.dropoff)}
          onDropoff={(d) => updateEndpoints(selection.pickup, d)}
          onSwap={swapEndpoints}
          onRoute={(summary) => handleRouteSummary(summary, 'google-routes')}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-start">
            <PlaceAutocompleteInput
              label={
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-teal-700" aria-hidden />
                  Pickup
                </span>
              }
              value={selection.pickup}
              bias={selection.pickup ?? undefined}
              placeholder={pickupPlaceholder}
              disabled={disabled}
              locating={locating}
              onClear={() => updateEndpoints(null, selectionRef.current.dropoff)}
              onUseCurrentLocation={() => void detectCurrentLocation(false)}
              onSelect={(p) => handleSearchSelect('pickup', p)}
            />

            <SwapEndpointsButton
              disabled={disabled || (!selection.pickup && !selection.dropoff)}
              onClick={swapEndpoints}
            />

            <PlaceAutocompleteInput
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Navigation className="size-3.5 text-rose-600" aria-hidden />
                  Drop-off
                </span>
              }
              value={selection.dropoff}
              bias={selection.pickup ?? undefined}
              placeholder="Where to?"
              disabled={disabled}
              onClear={() => updateEndpoints(selectionRef.current.pickup, null)}
              onSelect={(d) => handleSearchSelect('dropoff', d)}
            />
          </div>

          {/* Map interaction mode + quick GPS button */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-medium text-slate-600">
                Tap the map to set {mapTarget === 'pickup' ? 'the pickup (A)' : 'the drop-off (B)'}, or drag a pin:
              </span>
              <Segmented
                name="map-target"
                value={mapTarget}
                onChange={(next) => {
                  setMapTarget(next);
                  requestFocus(next);
                }}
                options={[
                  { value: 'pickup', label: 'Pickup pin (A)', disabled },
                  { value: 'dropoff', label: 'Drop-off pin (B)', disabled },
                ]}
              />
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={locating}
              disabled={disabled}
              onClick={() => void detectCurrentLocation(false)}
            >
              <LocateFixed className="size-3.5 text-teal-700" aria-hidden />
              Set pickup from current location
            </Button>
          </div>

          {!selection.pickup && selection.dropoff && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Pickup location isn&apos;t set yet. Tap anywhere on the map to place{' '}
              <span className="font-semibold">Pickup pin (A)</span>, type an address above, or use GPS.
            </p>
          )}

          {/* There from the start: a place that the search does not know can still be tapped */}
          <DhakaMap
            pickup={selection.pickup}
            dropoff={selection.dropoff}
            areas={areas}
            interactive={!disabled}
            focusRequest={focusRequest}
            onFocusRequest={requestFocus}
            onPickPoint={(coords) => {
              requestFocus(mapTarget);
              void setPinWithReverseGeocode(mapTarget, coords);
              // The next tap is for the other end, while that is still missing.
              if (mapTarget === 'pickup' && !selection.dropoff) setMapTarget('dropoff');
            }}
            onDragPin={(target, coords) => {
              setMapTarget(target);
              void setPinWithReverseGeocode(target, coords);
            }}
            onRoute={(summary) => handleRouteSummary(summary, 'osrm-road')}
            className="h-80"
          />

          {/* Distance summary pill */}
          {selection.pickup && selection.dropoff && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-800">
                  {selection.pickup.label} → {selection.dropoff.label}
                </span>
                <span aria-hidden>·</span>
                <span className="font-mono font-semibold text-teal-800">
                  {formatKm(selection.distanceKm)}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                {selection.source === 'osrm-road' ? 'Road route distance' : 'Estimated distance'}
              </span>
            </div>
          )}
        </div>
      )}

      {isSamePlace(selection) && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          Pickup and drop-off cannot be the same place. Choose a different destination.
        </p>
      )}
    </div>
  );
}
