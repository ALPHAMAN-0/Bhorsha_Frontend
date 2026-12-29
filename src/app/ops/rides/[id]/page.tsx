import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { OpsRide, RideSkeleton } from '@/features/trips/components/ops-ride';
import { rideRead } from '@/features/trips/reads';
import { Prefetch } from '@/lib/api/prefetch';
import { positiveInt } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Ride' };

export default function OpsRidePage({ params }: PageProps<'/ops/rides/[id]'>) {
  return (
    // params are runtime data, so they are read inside Suspense.
    <Suspense fallback={<RideSkeleton />}>
      <RideById params={params} />
    </Suspense>
  );
}

async function RideById({ params }: { params: PageProps<'/ops/rides/[id]'>['params'] }) {
  const id = positiveInt((await params).id);
  if (!id) notFound();
  return (
    <Prefetch reads={[rideRead(id)]}>
      <OpsRide id={id} />
    </Prefetch>
  );
}
