import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ButtonLink } from '@/components/ui/button';
import { MapListSkeleton } from '@/features/ops/list-skeleton';
import { OpsZones } from '@/features/zones/components/ops-zones';
import { zonesRead } from '@/features/zones/reads';
import { parseZoneFilters } from '@/features/zones/zones';
import { Prefetch } from '@/lib/api/prefetch';
import { fromPage } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Zones' };

export default function OpsZonesPage({ searchParams }: PageProps<'/ops/zones'>) {
  return (
    <>
      <PageHeader title="Zones" description="A vehicle type that a zone bans is not offered on any route through it" actions={<ButtonLink href="/ops/zones/new">New zone</ButtonLink>} />
      <Suspense fallback={<MapListSkeleton />}>
        <Prefetch reads={searchParams.then((params) => [zonesRead(parseZoneFilters(fromPage(params)))])}>
          <OpsZones />
        </Prefetch>
      </Suspense>
    </>
  );
}
