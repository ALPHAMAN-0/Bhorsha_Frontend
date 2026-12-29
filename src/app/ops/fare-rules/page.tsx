import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { FareRules } from '@/features/fares/components/fare-rules';

export const metadata: Metadata = { title: 'Fare rules' };

export default function OpsFareRulesPage() {
  return (
    <>
      <PageHeader title="Fare rules" description="A new fare is used for new bookings only. Locked fares never change." />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <FareRules />
      </Suspense>
    </>
  );
}
