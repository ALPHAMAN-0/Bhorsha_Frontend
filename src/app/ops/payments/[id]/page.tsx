import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { OpsPayment, PaymentSkeleton } from '@/features/ledger/components/ops-payment';
import { positiveInt } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Payment' };

export default function OpsPaymentPage({ params }: PageProps<'/ops/payments/[id]'>) {
  return (
    // params are runtime data, so they are read inside Suspense.
    <Suspense fallback={<PaymentSkeleton />}>
      <PaymentById params={params} />
    </Suspense>
  );
}

async function PaymentById({ params }: { params: PageProps<'/ops/payments/[id]'>['params'] }) {
  const id = positiveInt((await params).id);
  if (!id) notFound();
  return <OpsPayment id={id} />;
}
