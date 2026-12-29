import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { OpsDrivers } from '@/features/fleet/components/ops-drivers';
import { parseDriverFilters } from '@/features/fleet/filters';
import { driverListReads } from '@/features/fleet/reads';
import { ListSkeleton } from '@/features/ops/list-skeleton';
import { Prefetch } from '@/lib/api/prefetch';
import { fromPage } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Drivers' };

/** Admin only (proxy.ts and the API). */
export default function OpsDriversPage({ searchParams }: PageProps<'/ops/drivers'>) {
  return (
    <>
      <PageHeader title="Drivers" description="A driver can go online only after you approve their papers" />
      <Suspense fallback={<ListSkeleton />}>
        <Prefetch reads={searchParams.then((params) => driverListReads(parseDriverFilters(fromPage(params))))}>
          <OpsDrivers />
        </Prefetch>
      </Suspense>
    </>
  );
}
