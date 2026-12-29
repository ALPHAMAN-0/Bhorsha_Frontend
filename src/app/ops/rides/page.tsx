import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ListSkeleton } from '@/features/ops/list-skeleton';
import { OpsRidesView } from '@/features/trips/components/ops-rides-view';
import { parseRideFilters } from '@/features/trips/filters';
import { ridesRead } from '@/features/trips/reads';
import { Prefetch } from '@/lib/api/prefetch';
import { fromPage } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Rides' };

export default function OpsRidesPage({ searchParams }: PageProps<'/ops/rides'>) {
  return (
    <>
      <PageHeader title="Rides" description="Every ride, newest first, with the fare that was locked at booking" />
      <Suspense fallback={<ListSkeleton />}>
        <Prefetch reads={searchParams.then((params) => [ridesRead(parseRideFilters(fromPage(params)))])}>
          <OpsRidesView />
        </Prefetch>
      </Suspense>
    </>
  );
}
