'use client';

import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/table';
import { formatTk } from '@/lib/format';
import { useMyPayments, useRiderBalance } from '../hooks';
import type { Payment } from '../types';
import { LedgerEntries, MoneyRow } from './ledger-entries';
import { PaymentStatusBadge } from './payment-status-badge';

const LIMIT = 10;

/** The rider's ride credit, unpaid fees, and bKash payments with their refunds. */
export function RiderPayments() {
  return (
    <div className="space-y-6">
      <Balance />
      <Payments />
    </div>
  );
}

function Balance() {
  const balance = useRiderBalance();
  if (balance.isError) return <ErrorAlert error={balance.error} title="Your balance did not load" />;
  if (balance.isPending) return <Skeleton className="h-48 w-full" />;
  const { creditTk, feesOwedTk } = balance.data.pages[0].data;
  return (
    <Card>
      <CardBody className="grid gap-4 sm:grid-cols-2">
        <Amount label="Ride credit" value={creditTk} note="Change a driver could not give you. It pays part of your next cash fare; it is not paid out." />
        <Amount label="Unpaid fees" value={feesOwedTk} note="Late cancellation fees. The driver collects them with your next cash fare." />
      </CardBody>
      <div className="border-t border-slate-100">
        <LedgerEntries
          entries={balance.data.pages.flatMap((page) => page.data.entries)}
          hasMore={balance.hasNextPage}
          loadingMore={balance.isFetchingNextPage}
          onMore={() => void balance.fetchNextPage()}
          empty="Ride credit and fees show up here."
        />
      </div>
    </Card>
  );
}

function Amount({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{formatTk(value)}</p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </div>
  );
}

function Payments() {
  const [page, setPage] = useState(1);
  const payments = useMyPayments(page, LIMIT);
  return (
    <Card>
      <CardHeader title="bKash payments" description="Cash fares are not listed here: their receipts are under My rides." />
      {payments.isError ? (
        <CardBody>
          <ErrorAlert error={payments.error} title="Your payments did not load" />
        </CardBody>
      ) : payments.isPending ? (
        <CardBody>
          <Skeleton className="h-24 w-full" />
        </CardBody>
      ) : payments.data.items.length === 0 ? (
        <EmptyState title="No bKash payments yet" description="You can pay a fare by bKash from the ride page, any time before the drop-off." />
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {payments.data.items.map((payment) => (
              <MoneyRow key={payment.id} title={<PaymentStatusBadge status={payment.status} />} when={payment.createdAt}>
                {formatTk(payment.amountTk)}
                <PaymentDetails payment={payment} />
              </MoneyRow>
            ))}
          </ul>
          <Pagination {...payments.data.meta} onPage={setPage} />
        </>
      )}
    </Card>
  );
}

const REFUND_TEXT = { PENDING: 'on its way back', SUCCEEDED: 'refunded', FAILED: 'refund refused: support is on it' };

function PaymentDetails({ payment }: { payment: Payment }) {
  return (
    <div className="text-xs font-normal text-slate-500">
      {payment.refunds.map((refund) => (
        <p key={refund.id}>
          {formatTk(refund.amountTk)} {REFUND_TEXT[refund.status]}
        </p>
      ))}
      {payment.providerTrxId && <p className="font-mono">{payment.providerTrxId}</p>}
    </div>
  );
}
