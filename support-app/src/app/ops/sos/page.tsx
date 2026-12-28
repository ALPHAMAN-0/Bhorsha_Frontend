import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { SosList } from '@support/features/sos/components/sos-list';

export const metadata: Metadata = { title: 'SOS alerts' };

export default function OpsSosPage() {
  return (
    <>
      <PageHeader title="SOS alerts" description="People who asked for help." />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <SosList />
      </Suspense>
    </>
  );
}
