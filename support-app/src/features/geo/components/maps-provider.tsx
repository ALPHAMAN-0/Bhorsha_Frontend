'use client';

import { APIProvider } from '@vis.gl/react-google-maps';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { GOOGLE_MAPS_API_KEY, MAP_REGION } from '../config';

/**
 * Loads the Maps JavaScript API once for everything inside it: RideMap,
 * PlaceSearch and RouteLine all need to sit under a MapsProvider. Wrap only the
 * pages that show a map, so other pages don't download Google's script.
 */
export function MapsProvider({ children }: { children: ReactNode }) {
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <Alert tone="warning" title="Google Maps is not connected">
        Put your browser key in NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env, then restart pnpm dev.
      </Alert>
    );
  }

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} region={MAP_REGION} language="en">
      {children}
    </APIProvider>
  );
}
