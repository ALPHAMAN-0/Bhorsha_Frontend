import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsPayments } from '@/features/ledger/components/ops-payments';
import { Reconciliations } from '@/features/ledger/components/reconciliations';

export const metadata: Metadata = { title: 'Payments' };

export default function OpsPaymentsPage() {
  return (
    <>
      <PageHeader title="Payments" description="What riders and drivers paid with bKash. Cash fares are not listed: they never pass through bKash." />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <div className="space-y-6">
          <OpsPayments />
          <Reconciliations />
        </div>
      </Suspense>
    </>
  );
}
