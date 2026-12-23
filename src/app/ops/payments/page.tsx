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
      <PageHeader title="Payments" description="bKash payments of fares and driver dues, their refunds, and the nightly checks." />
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
