import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsDrivers } from '@/features/fleet/components/ops-drivers';

export const metadata: Metadata = { title: 'Drivers' };

/** Admin only (proxy.ts and the API). */
export default function OpsDriversPage() {
  return (
    <>
      <PageHeader title="Drivers" description="A driver can go online only after you approve their papers" />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <OpsDrivers />
      </Suspense>
    </>
  );
}
