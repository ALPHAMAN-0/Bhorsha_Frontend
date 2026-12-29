'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { NO_SELECTION, type TripSelection } from '@/features/trips/selection';

/**
 * The trip that a rider is planning. They choose the places on the home page, and the pages after it
 * (choosing a ride, rides going your way) need them too. This tab keeps it until the logout, so that
 * a reload does not lose it.
 */
const KEY = 'bhorsha-ride-selection';
const listeners = new Set<() => void>();
let plan: TripSelection | null = null;

const isEnd = (value: unknown): boolean =>
  value === null ||
  (typeof value === 'object' && value !== null && 'label' in value && typeof value.label === 'string' && 'lat' in value && typeof value.lat === 'number' && 'lng' in value && typeof value.lng === 'number');

function isSelection(value: unknown): value is TripSelection {
  return typeof value === 'object' && value !== null && 'pickup' in value && isEnd(value.pickup) && 'dropoff' in value && isEnd(value.dropoff) && 'distanceKm' in value && typeof value.distanceKm === 'number';
}

function read(): TripSelection {
  if (plan) return plan;
  plan = NO_SELECTION;
  try {
    const kept: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null');
    if (isSelection(kept)) plan = kept;
  } catch {
    // No storage, or something else is in it: the rider chooses again.
  }
  return plan;
}

export function setTripPlan(next: TripSelection): void {
  plan = next;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode: the plan lives until the page is loaded again.
  }
  listeners.forEach((tell) => tell());
}

/** At the logout: the next person at this device does not see where the last one went. */
export function clearTripPlan(): void {
  plan = NO_SELECTION;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
  listeners.forEach((tell) => tell());
}

function subscribe(tell: () => void): () => void {
  listeners.add(tell);
  return () => listeners.delete(tell);
}

const onTheServer = () => NO_SELECTION;

export const useTripPlan = (): TripSelection => useSyncExternalStore(subscribe, read, onTheServer);

/** Once a driver has the ride, the plan has become that trip: the next one starts from an empty plan. */
export function useEndPlan(isDriven: boolean): void {
  useEffect(() => {
    if (isDriven) clearTripPlan();
  }, [isDriven]);
}
