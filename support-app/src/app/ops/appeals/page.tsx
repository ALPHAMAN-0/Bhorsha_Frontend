import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsAppeals } from '@support/features/cases/components/ops-appeals';

export const metadata: Metadata = { title: 'Appeals' };

export default function OpsAppealsPage() {
  return (
    <>
      <PageHeader title="Appeals" description="A strike does not count while its appeal waits. The officer who issued it cannot decide." />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <OpsAppeals />
      </Suspense>
    </>
  );
}
