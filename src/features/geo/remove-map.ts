import type { Map as LeafletMap } from 'leaflet';

/**
 * Removes a map, also in the middle of a zoom. Leaflet ends a zoom with a timer that it does not stop: 250 ms
 * later it looks for parts of the map that are gone by then, and the browser reports an error.
 */
export function removeMap(map: LeafletMap): void {
  (map as unknown as { _animatingZoom: boolean })._animatingZoom = false;
  map.remove();
}
