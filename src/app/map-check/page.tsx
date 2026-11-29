import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { MapsProvider } from '@/features/geo/components/maps-provider';
import { TripPlanner } from '@/features/geo/components/trip-planner';

export const metadata: Metadata = { title: 'Map check' };

/**
 * A development page for checking the Google Maps connection without logging
 * in: it is outside the matcher in src/proxy.ts. Production builds answer 404,
 * so the public can't use up the Maps quota through it. Delete it once the
 * rider's "Book a ride" page shows the map.
 */
export default function MapCheckPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <PageHeader
        title="Map check"
        description="Search a pickup and a drop-off. If the map, both pins, the route line and the road distance appear, Google Maps is connected."
      />
      <MapsProvider>
        <TripPlanner />
      </MapsProvider>
    </main>
  );
}
