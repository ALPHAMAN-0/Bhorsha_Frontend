import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageSkeleton } from '@/components/ui/feedback';
import { OpsRideDetail } from '@/features/rider/components/ops-ride-detail';

// Ride id is runtime data; the page streams after the shell.
export const instant = false;

export const metadata: Metadata = { title: 'Ride details' };

async function RideDetailFromParams({ params }: { params: PageProps<'/ops/rides/[id]'>['params'] }) {
  const { id } = await params;
  return <OpsRideDetail rideId={Number(id)} />;
}

export default function OpsRideDetailPage(props: PageProps<'/ops/rides/[id]'>) {
  return (
    <AppShell area="ops">
      <Suspense fallback={<PageSkeleton />}>
        <RideDetailFromParams params={props.params} />
      </Suspense>
    </AppShell>
  );
}
