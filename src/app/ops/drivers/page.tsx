import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { DriverList, PaperQueue } from '@/features/fleet/components/ops-drivers';

export const metadata: Metadata = { title: 'Drivers' };

/** Admin only (proxy.ts and the API). */
export default function OpsDriversPage() {
  return (
    <>
      <PageHeader title="Drivers" description="Check their papers, then decide who may drive." />
      <div className="space-y-6">
        <PaperQueue />
        {/* useSearchParams needs a Suspense boundary. */}
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <DriverList />
        </Suspense>
      </div>
    </>
  );
}
