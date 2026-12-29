'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { UserRef } from '@/features/ops/user-ref';
import { ApiError } from '@/lib/api/errors';
import { useRead } from '@/lib/api/use-read';
import { formatDateTime, formatTk } from '@/lib/format';
import { refundableTk } from '../filters';
import { paymentRead } from '../reads';
import { PURPOSE } from './ops-payments';
import { PaymentStatusBadge } from './payment-status-badge';
import { RefundDialog } from './refund-dialog';
import { Refunds } from './refunds';

const ALL_PAYMENTS = { href: '/ops/payments', label: 'All payments' };

/** One payment with its refunds. Support and Admin refund; only an Admin settles an unclear refund. */
export function OpsPayment({ id }: { id: number }) {
  const { data: payment, error, isPending } = useRead(paymentRead(id));
  const [refunding, setRefunding] = useState(false);
  if (isPending) return <PaymentSkeleton />;
  if (error || !payment) {
    return (
      <>
        <PageHeader title={`Payment #${id}`} back={ALL_PAYMENTS} />
        {error instanceof ApiError && error.status === 404 ? (
          <EmptyState title={`Payment #${id} was not found`} description="Check the number, or look for it in the list." />
        ) : (
          <ErrorAlert error={error} title="Could not load the payment" />
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {PURPOSE[payment.purpose]}, {formatTk(payment.amountTk)} <PaymentStatusBadge status={payment.status} />
          </span>
        }
        description={payment.failureReason ?? `Payment #${payment.id}, started ${formatDateTime(payment.createdAt)}`}
        back={ALL_PAYMENTS}
        actions={
          refundableTk(payment) > 0 && (
            <Button variant="secondary" onClick={() => setRefunding(true)}>
              Refund
            </Button>
          )
        }
      />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Details" />
          <CardBody>
            <DetailList
              items={[
                { label: 'Amount', value: formatTk(payment.amountTk) },
                { label: 'Paid back', value: formatTk(payment.refundedTk) },
                { label: 'Paid by', value: <UserRef id={payment.payerUserId} /> },
                { label: 'Seat', value: payment.ridePassengerId ? `#${payment.ridePassengerId}` : '—' },
                { label: 'Provider', value: payment.provider },
                { label: 'bKash payment id', value: payment.providerRef ?? '—' },
                { label: 'bKash transaction id', value: payment.providerTrxId ?? '—' },
                payment.completedAt
                  ? { label: 'Finished', value: formatDateTime(payment.completedAt) }
                  : { label: 'Runs out', value: formatDateTime(payment.expiresAt) },
              ]}
            />
          </CardBody>
        </Card>
        <Refunds refunds={payment.refunds} />
      </div>
      {refunding && <RefundDialog payment={payment} onClose={() => setRefunding(false)} />}
    </>
  );
}

export function PaymentSkeleton() {
  return (
    <>
      <PageHeader title={<Skeleton className="h-8 w-72" />} description={<Skeleton className="h-4.5 w-64" />} back={ALL_PAYMENTS} />
      <div className="space-y-6">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </>
  );
}
