import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsFloods } from '@/features/zones/components/ops-floods';

export const metadata: Metadata = { title: 'Flood reports' };

export default function OpsFloodsPage() {
  return (
    <>
      <PageHeader title="Flood reports" description="A report ends by itself after 3 hours" />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-88 w-full" />}>
        <OpsFloods />
      </Suspense>
    </>
  );
}
