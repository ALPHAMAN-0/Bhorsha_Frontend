import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ButtonLink } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { OpsZones } from '@/features/zones/components/ops-zones';

export const metadata: Metadata = { title: 'Zones' };

export default function OpsZonesPage() {
  return (
    <>
      <PageHeader title="Zones" description="A vehicle type that a zone bans is not offered on any route through it" actions={<ButtonLink href="/ops/zones/new">New zone</ButtonLink>} />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <OpsZones />
      </Suspense>
    </>
  );
}
