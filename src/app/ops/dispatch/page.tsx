import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { DispatchInspector } from '@/features/dispatch/components/dispatch-inspector';
import { parseDispatchFilters } from '@/features/dispatch/filters';
import { dispatchReads } from '@/features/dispatch/reads';
import { ListSkeleton } from '@/features/ops/list-skeleton';
import { Prefetch } from '@/lib/api/prefetch';
import { fromPage } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Dispatch' };

/** Who was offered which ride and what they answered. Add ?rideId= for one ride's timeline. */
export default function OpsDispatchPage({ searchParams }: PageProps<'/ops/dispatch'>) {
  return (
    <>
      <PageHeader title="Dispatch" description="Which drivers were offered a ride, and what they answered" />
      <Suspense fallback={<ListSkeleton />}>
        <Prefetch reads={searchParams.then((params) => dispatchReads(parseDispatchFilters(fromPage(params))))}>
          <DispatchInspector />
        </Prefetch>
      </Suspense>
    </>
  );
}
