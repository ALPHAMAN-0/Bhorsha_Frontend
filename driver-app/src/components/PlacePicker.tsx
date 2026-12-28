'use client';

import { useId, useState } from 'react';
import { PLACES } from '@/lib/places';
import { pointForm, typedPoint } from '@/lib/schemas';
import type { Place } from '@/lib/types';
import { TextField } from './TextField';

const TYPED = 'typed';

interface Props {
  label: string;
  initial?: Place | null;
  /** null until a whole place is chosen. */
  onChange: (place: Place | null) => void;
}

/** A known Dhaka place, or a typed latitude and longitude (there is no address search yet). */
export function PlacePicker({ label, initial = null, onChange }: Props) {
  const isListed = PLACES.some((place) => place.label === initial?.label);
  const [choice, setChoice] = useState(
    initial ? (isListed ? initial.label : TYPED) : '',
  );
  const [lat, setLat] = useState(initial ? String(initial.lat) : '');
  const [lng, setLng] = useState(initial ? String(initial.lng) : '');

  const id = useId();

  /** Nothing is wrong with a box that is still empty. */
  const degreesField = (
    name: 'lat' | 'lng',
    value: string,
    onType: (typed: string) => void,
  ) => ({
    id: `${id}-${name}`,
    name,
    value,
    onChange: onType,
    problem: value.trim()
      ? pointForm.shape[name].safeParse(value).error?.issues[0].message
      : undefined,
  });

  function choose(next: string) {
    setChoice(next);
    if (next === TYPED) {
      type(lat, lng);
    } else {
      onChange(PLACES.find((place) => place.label === next) ?? null);
    }
  }

  function type(nextLat: string, nextLng: string) {
    setLat(nextLat);
    setLng(nextLng);
    const point = typedPoint(nextLat, nextLng);
    onChange(
      point && {
        ...point,
        label: `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`,
      },
    );
  }

  return (
    <>
      <label>
        {label}
        <select value={choice} onChange={(e) => choose(e.target.value)}>
          <option value="">Choose a place</option>
          {PLACES.map((place) => (
            <option key={place.label} value={place.label}>
              {place.label}
            </option>
          ))}
          <option value={TYPED}>Type a location…</option>
        </select>
      </label>
      {choice === TYPED && (
        <div className="pair">
          <TextField
            label="Latitude"
            field={degreesField('lat', lat, (typed) => type(typed, lng))}
            inputMode="decimal"
            placeholder="23.7806"
          />
          <TextField
            label="Longitude"
            field={degreesField('lng', lng, (typed) => type(lat, typed))}
            inputMode="decimal"
            placeholder="90.4070"
          />
        </div>
      )}
    </>
  );
}
