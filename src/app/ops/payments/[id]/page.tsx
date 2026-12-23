import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsPayment } from '@/features/ledger/components/ops-payment';
import { positiveInt } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Payment' };

export default function OpsPaymentPage({ params }: PageProps<'/ops/payments/[id]'>) {
  return (
    <>
      <PageHeader title="Payment" back={{ href: '/ops/payments', label: 'All payments' }} />
      {/* params are runtime data, so they are read inside Suspense. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <PaymentById params={params} />
      </Suspense>
    </>
  );
}

async function PaymentById({ params }: { params: PageProps<'/ops/payments/[id]'>['params'] }) {
  const id = positiveInt((await params).id);
  if (!id) notFound();
  return <OpsPayment id={id} />;
}
