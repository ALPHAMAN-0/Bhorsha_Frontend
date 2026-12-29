import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { OpsPayments } from '@/features/ledger/components/ops-payments';
import { Reconciliations } from '@/features/ledger/components/reconciliations';
import { parsePaymentFilters } from '@/features/ledger/filters';
import { paymentsRead, reconciliationsRead } from '@/features/ledger/reads';
import { ListSkeleton } from '@/features/ops/list-skeleton';
import { Prefetch } from '@/lib/api/prefetch';
import { fromPage } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Payments' };

/** The two lists do not wait for each other. */
export default function OpsPaymentsPage({ searchParams }: PageProps<'/ops/payments'>) {
  return (
    <>
      <PageHeader title="Payments" description="What riders and drivers paid with bKash. Cash fares are not listed: they never pass through bKash." />
      <div className="space-y-6">
        <Suspense fallback={<ListSkeleton />}>
          <Prefetch reads={searchParams.then((params) => [paymentsRead(parsePaymentFilters(fromPage(params)))])}>
            <OpsPayments />
          </Prefetch>
        </Suspense>
        <Suspense fallback={<ListSkeleton rows={3} />}>
          <Prefetch reads={[reconciliationsRead]}>
            <Reconciliations />
          </Prefetch>
        </Suspense>
      </div>
    </>
  );
}
