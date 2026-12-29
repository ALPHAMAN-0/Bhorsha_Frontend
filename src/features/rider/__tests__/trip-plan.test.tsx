import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isBookable, NO_SELECTION, selectionOf } from '@/features/trips/selection';

const KEY = 'bhorsha-ride-selection';
const banani = { label: 'Banani', lat: 23.794, lng: 90.4043 };
const uttara = { label: 'Uttara Sector 7', lat: 23.8728, lng: 90.3984 };

/** The page is loaded again: the module starts from nothing, and this tab still has its storage. */
async function loadAgain() {
  vi.resetModules();
  return import('../trip-plan');
}

describe('the trip that a rider is planning', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('is the same on every page, and survives a reload', async () => {
    const { setTripPlan, useTripPlan } = await loadAgain();
    const { result } = renderHook(() => useTripPlan());
    expect(result.current).toEqual(NO_SELECTION);

    act(() => setTripPlan(selectionOf(banani, uttara)));
    expect(result.current).toMatchObject({ pickup: banani, dropoff: uttara });

    const reloaded = await loadAgain();
    expect(renderHook(() => reloaded.useTripPlan()).result.current).toMatchObject({ pickup: banani, dropoff: uttara });
  });

  it('is forgotten at the logout, on this page and after a reload', async () => {
    const { setTripPlan, clearTripPlan, useTripPlan } = await loadAgain();
    const { result } = renderHook(() => useTripPlan());
    act(() => setTripPlan(selectionOf(banani, uttara)));
    act(() => clearTripPlan());
    expect(result.current).toEqual(NO_SELECTION);
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it('ignores what is not a plan', async () => {
    for (const kept of ['{', '"text"', '{"pickup":{"label":"Banani"},"dropoff":null,"distanceKm":1}', '{"pickup":null}']) {
      window.sessionStorage.setItem(KEY, kept);
      const { useTripPlan } = await loadAgain();
      expect(renderHook(() => useTripPlan()).result.current).toEqual(NO_SELECTION);
    }
  });
});

describe('a trip between two places', () => {
  it('can be booked when both ends are known, differ, and are not too far apart', () => {
    expect(isBookable(NO_SELECTION)).toBe(false);
    expect(isBookable(selectionOf(banani, null))).toBe(false);
    expect(isBookable(selectionOf(banani, { ...banani }))).toBe(false);
    expect(isBookable(selectionOf(banani, uttara))).toBe(true);
    expect(isBookable(selectionOf(banani, { label: 'Chattogram', lat: 22.3569, lng: 91.7832 }))).toBe(false);
  });

  it('is at least 0.5 km for the API, also between two near corners', () => {
    expect(selectionOf(banani, { ...banani, lat: banani.lat + 0.001 }).distanceKm).toBe(0.5);
  });
});
