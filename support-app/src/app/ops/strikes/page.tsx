import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsStrikes } from '@support/features/cases/components/ops-strikes';

export const metadata: Metadata = { title: 'Strikes' };

export default function OpsStrikesPage() {
  return (
    <>
      <PageHeader title="Strikes and appeals" description="Decide every appeal within 72 hours" />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <OpsStrikes />
      </Suspense>
    </>
  );
}
