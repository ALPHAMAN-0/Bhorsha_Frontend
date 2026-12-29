'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/feedback';
import { expectMap } from '@/features/geo/open-street-map';
import { cn } from '@/lib/cn';
import type { LatLng } from '@/lib/geo';
import type { MapShape } from '../zones';

/** In a file of its own: Leaflet and its styles are loaded after the page, and only on the pages with this map. */
const Canvas = dynamic(() => import('./zone-map-canvas').then((module) => module.ZoneMapCanvas), {
  ssr: false,
  loading: () => <Skeleton className="absolute inset-0 rounded-none" />,
});

/** Zones and flood reports on a map. With onPick, a click gives the place that was clicked. */
export function ZoneMap({ className, ...props }: { shapes: MapShape[]; onPick?: (point: LatLng) => void; className?: string }) {
  expectMap();
  // The box is in the page from the start, so nothing moves when the map comes. "isolate" keeps
  // Leaflet's own layers below the page's header and menus.
  return (
    <div className={cn('relative isolate w-full overflow-hidden bg-subtle', className)}>
      <Canvas {...props} />
    </div>
  );
}
