'use client';

import { Fragment, type ReactNode } from 'react';
import { MapsProvider } from '@/features/geo/components/maps-provider';
import { PlaceSearch } from '@/features/geo/components/place-search';
import { GOOGLE_MAPS_API_KEY } from '@/features/geo/config';
import { PlaceAutocompleteInput } from '@/features/trips/components/place-autocomplete-input';
import type { Place } from '@/lib/geo';

/** Around the place fields of a page: it loads Google's script once, and only when there is a key for it. */
export const PlaceFields = ({ children }: { children: ReactNode }) => {
  const Provider = GOOGLE_MAPS_API_KEY ? MapsProvider : Fragment;
  return <Provider>{children}</Provider>;
};

/** A search for a place: Google's when there is a key for it, else the free one. */
export function PlaceField({
  label,
  value,
  near,
  placeholder,
  onSelect,
  onClear,
}: {
  label: string;
  value: Place | null;
  /** Places near this one come first. */
  near?: Place | null;
  placeholder: string;
  onSelect: (place: Place) => void;
  onClear: () => void;
}) {
  if (GOOGLE_MAPS_API_KEY) {
    return (
      <div className="space-y-1.5">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <PlaceSearch placeholder={value?.label || placeholder} onSelect={onSelect} />
      </div>
    );
  }
  return <PlaceAutocompleteInput label={label} value={value} bias={near} placeholder={placeholder} onSelect={onSelect} onClear={onClear} />;
}
