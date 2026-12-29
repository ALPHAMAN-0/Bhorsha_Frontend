import L from 'leaflet';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { removeMap } from './remove-map';

/** Starts a zoom the way Leaflet does it in a browser. jsdom has no animations, so Leaflet would not start one here. */
function startZoom(map: L.Map) {
  (map as unknown as { _animateZoom: (center: L.LatLng, zoom: number, start: boolean) => void })._animateZoom(L.latLng(23.79, 90.4), 14, true);
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

it('removes a map that is still zooming, without an error afterwards', () => {
  const box = document.createElement('div');
  const map = L.map(box, { center: [23.78, 90.41], zoom: 13 });
  startZoom(map);
  removeMap(map);
  expect(() => vi.advanceTimersByTime(300)).not.toThrow();
  // The place on the page can take a new map.
  expect(() => L.map(box, { center: [23.78, 90.41], zoom: 13 })).not.toThrow();
});
