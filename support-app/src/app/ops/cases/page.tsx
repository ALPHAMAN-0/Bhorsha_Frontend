import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { CaseQueue } from '@support/features/cases/components/case-queue';

export const metadata: Metadata = { title: 'Cases' };

/** The complaint queue: newest cases first, filtered by status, category and assignee. */
export default function OpsCasesPage() {
  return (
    <>
      <PageHeader title="Case queue" description="Complaints from riders and drivers. Open a case to assign it, review it and resolve it." />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <CaseQueue />
      </Suspense>
    </>
  );
}
