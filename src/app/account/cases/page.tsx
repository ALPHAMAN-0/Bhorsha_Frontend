import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageSkeleton } from '@/components/ui/feedback';
import { MyCases } from '@/features/account/components/my-cases';

export const metadata: Metadata = { title: 'Report a problem' };

export default function MyCasesPage() {
  return (
    <>
      <PageHeader title="Report a problem" description="A person at Bhorsha Ride reads every report. You can add photos after you send it." />
      {/* The form reads ?ride= from the address. */}
      <Suspense fallback={<PageSkeleton />}>
        <MyCases />
      </Suspense>
    </>
  );
}
