import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { DispatchInspector } from '@/features/dispatch/components/dispatch-inspector';

export const metadata: Metadata = { title: 'Dispatch inspector' };

/** Who was offered which ride and what they answered. Add ?rideId= for one ride's timeline. */
export default function OpsDispatchPage() {
  return (
    <>
      <PageHeader title="Dispatch inspector" description="Recent offers to drivers, with a timeline for any ride." />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <DispatchInspector />
      </Suspense>
    </>
  );
}
