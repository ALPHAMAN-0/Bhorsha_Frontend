import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/ui/feedback';
import { RiderRideFlow } from '@/features/rider/components/rider-ride-flow';
import { positiveInt } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Your ride' };

export default function RiderRidePage({ params }: PageProps<'/rider/ride/[id]'>) {
  return (
    // params are runtime data, so they are read inside Suspense.
    <Suspense fallback={<PageSkeleton />}>
      <RideById params={params} />
    </Suspense>
  );
}

async function RideById({ params }: { params: PageProps<'/rider/ride/[id]'>['params'] }) {
  const id = positiveInt((await params).id);
  if (!id) notFound();
  return <RiderRideFlow rideId={id} />;
}
