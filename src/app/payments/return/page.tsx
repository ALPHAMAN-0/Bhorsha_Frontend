import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PaymentReturn } from '@/features/ledger/components/payment-result';

export const metadata: Metadata = { title: 'Payment' };

/** Not in the proxy's matcher on purpose: a driver who paid from the driver app has no login here. */
export default function PaymentReturnPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-slate-50" />}>
      <PaymentReturn />
    </Suspense>
  );
}
