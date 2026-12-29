import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { FareRules } from '@/features/fares/components/fare-rules';
import { parseFareFilters } from '@/features/fares/fares';
import { fareHistoryRead, fareRulesRead } from '@/features/fares/reads';
import { ListSkeleton } from '@/features/ops/list-skeleton';
import { Prefetch } from '@/lib/api/prefetch';
import { fromPage } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Fare rules' };

/** Admin only (proxy.ts and the API). */
export default function OpsFareRulesPage({ searchParams }: PageProps<'/ops/fare-rules'>) {
  return (
    <>
      <PageHeader title="Fare rules" description="A new fare is used for new bookings only. Locked fares never change." />
      <Suspense fallback={<ListSkeleton />}>
        <Prefetch reads={searchParams.then((params) => [fareRulesRead, fareHistoryRead(parseFareFilters(fromPage(params)))])}>
          <FareRules />
        </Prefetch>
      </Suspense>
    </>
  );
}
