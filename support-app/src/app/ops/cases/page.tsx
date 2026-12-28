import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { CaseQueue } from '@support/features/cases/components/case-queue';

export const metadata: Metadata = { title: 'Cases' };

/** O07 support case queue. */
export default function OpsCasesPage() {
  return (
    <>
      <PageHeader title="Cases" description="Oldest safety cases come first" />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <CaseQueue />
      </Suspense>
    </>
  );
}
