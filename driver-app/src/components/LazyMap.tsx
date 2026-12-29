'use client';

import dynamic from 'next/dynamic';

/** The room of the map, while it loads and when it cannot: the page around it goes on. */
function NoMap() {
  return <div className="map" />;
}

/**
 * The map and Leaflet are fetched only by a page that shows them, not by every page (SOS, which
 * can show a map, is on all of them). Without a connection the driver keeps the buttons.
 */
export const LazyMap = dynamic(
  () =>
    import('./DriverMap').then(
      ({ DriverMap }) => DriverMap,
      () => NoMap,
    ),
  { ssr: false, loading: NoMap },
);
