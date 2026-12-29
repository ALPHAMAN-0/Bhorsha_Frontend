import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { MapListSkeleton } from '@/features/ops/list-skeleton';
import { OpsFloods } from '@/features/zones/components/ops-floods';
import { floodsRead } from '@/features/zones/reads';
import { parseFloodFilters } from '@/features/zones/zones';
import { Prefetch } from '@/lib/api/prefetch';
import { fromPage } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Flood reports' };

export default function OpsFloodsPage({ searchParams }: PageProps<'/ops/floods'>) {
  return (
    <>
      <PageHeader title="Flood reports" description="A report ends by itself after 3 hours" />
      <Suspense fallback={<MapListSkeleton />}>
        <Prefetch reads={searchParams.then((params) => [floodsRead(parseFloodFilters(fromPage(params)))])}>
          <OpsFloods />
        </Prefetch>
      </Suspense>
    </>
  );
}
