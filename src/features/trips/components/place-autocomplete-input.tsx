'use client';

import { LoaderCircle, LocateFixed, MapPin, X } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useEffect, useId, useState } from 'react';
import { Field, Input } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { formatPoint } from '@/lib/format';
import type { Place } from '@/lib/geo';
import { filterLocalPlaces, searchPlaces } from '../geocoding';

import type { LatLngPoint } from '../types';

/**
 * Worldwide type-ahead place input with instant local picks + live global
 * OpenStreetMap autocomplete (Photon location-biased + Nominatim fallback).
 * When `onUseCurrentLocation` is provided (e.g. on Pickup), riders can also
 * pick their GPS location directly inside the field or dropdown.
 */
export function PlaceAutocompleteInput({
  label,
  value,
  bias,
  placeholder,
  disabled = false,
  onSelect,
  onClear,
  onUseCurrentLocation,
  locating = false,
}: {
  label: ReactNode;
  value: Place | null;
  bias?: LatLngPoint | null;
  placeholder?: string;
  disabled?: boolean;
  onSelect: (place: Place) => void;
  onClear?: () => void;
  onUseCurrentLocation?: () => void;
  locating?: boolean;
}) {
  const listboxId = useId();
  const valueLabel = value?.label ?? '';
  const [draft, setDraft] = useState<{ anchor: string; text: string } | null>(null);
  const queryText = draft && draft.anchor === valueLabel ? draft.text : valueLabel;

  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [remoteResults, setRemoteResults] = useState<Place[] | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isTypingCustom = Boolean(draft && draft.anchor === valueLabel);
  const localSuggestions = filterLocalPlaces(isTypingCustom ? queryText : '', 6);
  const suggestions =
    remoteResults && isTypingCustom && queryText.trim().length >= 2
      ? remoteResults
      : localSuggestions;

  useEffect(() => {
    if (!open || !isTypingCustom) return;
    const trimmed = queryText.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      const found = await searchPlaces(trimmed, controller.signal, bias ?? undefined);
      if (!controller.signal.aborted) {
        setRemoteResults(found);
        setActiveIndex(0);
        setSearching(false);
      }
    }, 180);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
      setSearching(false);
    };
  }, [open, isTypingCustom, queryText, bias]);

  function choosePlace(place: Place) {
    setDraft(null);
    setRemoteResults(null);
    setOpen(false);
    onSelect(place);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (idx + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => (idx - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = suggestions[activeIndex] ?? suggestions[0];
      if (target) choosePlace(target);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setDraft(null);
    }
  }

  const fieldHint = value
    ? formatPoint(value)
    : locating
      ? 'Detecting your current location…'
      : undefined;

  return (
    <div className="relative">
      <Field label={label} hint={fieldHint}>
        <div className="relative">
          <Input
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            value={queryText}
            placeholder={locating && !queryText ? 'Detecting your current location…' : placeholder}
            disabled={disabled}
            className={onUseCurrentLocation ? 'pr-24' : 'pr-16'}
            onFocus={() => {
              setOpen(true);
              setActiveIndex(0);
            }}
            onBlur={() => {
              window.setTimeout(() => {
                setOpen(false);
                setDraft(null);
                setRemoteResults(null);
              }, 150);
            }}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              setDraft({ anchor: valueLabel, text: e.target.value });
              setRemoteResults(null);
              setActiveIndex(0);
              setOpen(true);
            }}
          />
          <div className="absolute inset-y-0 right-2 flex items-center gap-1">
            {(searching || locating) && (
              <LoaderCircle className="size-4 animate-spin text-[#0B7266]" aria-hidden />
            )}
            {onUseCurrentLocation && !disabled && (
              <button
                type="button"
                aria-label="Set pickup from current location"
                title="Use my current location"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(false);
                  setDraft(null);
                  onUseCurrentLocation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className="rounded-md p-1 text-[#0B7266] hover:bg-[#dcf2e3]"
              >
                <LocateFixed className="size-4" aria-hidden />
              </button>
            )}
            {!disabled && queryText.length > 0 && (
              <button
                type="button"
                aria-label="Clear location text"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onClear?.();
                  setDraft({ anchor: onClear ? '' : valueLabel, text: '' });
                  setRemoteResults(null);
                  setOpen(true);
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            )}
          </div>
        </div>
      </Field>

      {open && !disabled && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Location suggestions"
          className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {onUseCurrentLocation && (
            <li role="option" aria-selected={false} className="border-b border-slate-100">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setDraft(null);
                  setOpen(false);
                  onUseCurrentLocation();
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-medium text-[#0B7266] hover:bg-[#dcf2e3]"
              >
                <LocateFixed className="size-4 shrink-0 text-[#0B7266]" aria-hidden />
                <span>Use my current location (GPS)</span>
              </button>
            </li>
          )}

          {suggestions.length === 0 ? (
            <li className="px-3 py-2.5 text-xs text-slate-500">
              {searching
                ? 'Searching places worldwide…'
                : 'No matching location found — try another place name or click on the map.'}
            </li>
          ) : (
            suggestions.map((place, idx) => (
              <li
                key={`${place.label}-${place.lat}-${place.lng}`}
                role="option"
                aria-selected={idx === activeIndex}
              >
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choosePlace(place);
                  }}
                  className={cn(
                    'flex w-full items-start gap-2.5 px-3 py-2 text-left text-sm transition-colors',
                    idx === activeIndex
                      ? 'bg-[#dcf2e3] text-[#10231b]'
                      : 'text-slate-700 hover:bg-slate-50',
                  )}
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-[#0B7266]" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{place.label}</span>
                    <span className="block font-mono text-[11px] text-slate-400">
                      {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                    </span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
