import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageSkeleton } from '@/components/ui/feedback';
import { RiderRideFlow } from '@/features/rider/components/rider-ride-flow';

// Ride id is runtime data; the page streams after the shell.
export const instant = false;

export const metadata: Metadata = { title: 'Your ride' };

export default async function RiderRidePage(props: PageProps<'/rider/ride/[id]'>) {
  const { id } = await props.params;
  const rideId = Number(id);
  return (
    <AppShell area="rider">
      <Suspense fallback={<PageSkeleton />}>
        <RiderRideFlow rideId={rideId} />
      </Suspense>
    </AppShell>
  );
}
