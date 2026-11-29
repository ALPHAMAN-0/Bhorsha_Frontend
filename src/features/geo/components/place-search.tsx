'use client';

import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { useEffect, useEffectEvent, useRef } from 'react';
import type { Place } from '@/lib/geo';

/**
 * Google's place search box (Places API New), limited to Bangladesh. When a
 * suggestion is picked it fetches only the name and coordinates, which keeps the
 * billed fields to a minimum, and hands them to onSelect as a Place. Must sit
 * inside a MapsProvider.
 */
export function PlaceSearch({
  placeholder = 'Search for a place',
  onSelect,
}: {
  placeholder?: string;
  onSelect: (place: Place) => void;
}) {
  const places = useMapsLibrary('places');
  const box = useRef<HTMLDivElement>(null);
  const select = useEffectEvent(onSelect);

  useEffect(() => {
    const container = box.current;
    if (!places || !container) return;

    const input = new places.PlaceAutocompleteElement({ includedRegionCodes: ['bd'], placeholder });
    input.style.width = '100%';
    input.style.colorScheme = 'light';

    const handleSelect = async ({ placePrediction }: google.maps.places.PlacePredictionSelectEvent) => {
      try {
        const place = placePrediction.toPlace();
        await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
        if (!place.location) return;
        select({
          label: place.displayName ?? place.formattedAddress ?? 'Selected place',
          lat: round6(place.location.lat()),
          lng: round6(place.location.lng()),
        });
      } catch (error) {
        // Usually Places API (New) is not enabled for the key; Google's message says which.
        console.error('Google Places request failed:', error);
      }
    };

    input.addEventListener('gmp-select', handleSelect);
    container.replaceChildren(input);
    return () => {
      input.removeEventListener('gmp-select', handleSelect);
      input.remove();
    };
  }, [places, placeholder]);

  return <div ref={box} className="min-h-10" />;
}

/** Six decimals (about 10 cm), the same precision as currentPosition() in lib/geo. */
function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
