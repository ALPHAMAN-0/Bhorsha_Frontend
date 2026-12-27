'use client';

import { type FormEvent, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Input, Segmented, Textarea } from '@/components/ui/field';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useRole } from '@/features/identity/use-role';
import { formatDateTime, formatTk } from '@/lib/format';
import { nasrinAppUrl } from '@/lib/nasrin-app';
import { refundableTk } from '../filters';
import { usePayment, useResolveRefund } from '../hooks';
import type { Payment, Refund } from '../types';
import { PURPOSE } from './ops-payments';
import { PaymentStatusBadge } from './payment-status-badge';
import { RefundDialog } from './refund-dialog';

/** One payment with its refunds. Support and Admin refund; only an Admin settles an unclear refund. */
export function OpsPayment({ id }: { id: number }) {
  const { data: payment, error, isPending } = usePayment(id);
  const [refunding, setRefunding] = useState(false);
  if (isPending) return <Skeleton className="h-64 w-full" />;
  if (error || !payment) return <ErrorAlert error={error} title="Could not load the payment" />;
  const refundable = refundableTk(payment);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              Payment #{payment.id} <PaymentStatusBadge status={payment.status} />
            </span>
          }
          description={payment.failureReason ?? undefined}
          actions={
            refundable > 0 && (
              <Button variant="secondary" size="sm" onClick={() => setRefunding(true)}>
                Refund
              </Button>
            )
          }
        />
        <CardBody>
          <DetailList
            items={[
              { label: 'Amount', value: formatTk(payment.amountTk) },
              { label: 'Refunded', value: formatTk(payment.refundedTk) },
              { label: 'Paid for', value: PURPOSE[payment.purpose] },
              { label: 'Payer', value: `User #${payment.payerUserId}` },
              { label: 'Seat', value: payment.ridePassengerId ? `#${payment.ridePassengerId}` : '—' },
              { label: 'Provider', value: payment.provider },
              { label: 'bKash payment id', value: payment.providerRef ?? '—' },
              { label: 'bKash transaction id', value: payment.providerTrxId ?? '—' },
              { label: 'Started', value: formatDateTime(payment.createdAt) },
              payment.completedAt
                ? { label: 'Finished', value: formatDateTime(payment.completedAt) }
                : { label: 'Runs out', value: formatDateTime(payment.expiresAt) },
            ]}
          />
        </CardBody>
      </Card>
      <Refunds payment={payment} />
      {refunding && <RefundDialog payment={payment} onClose={() => setRefunding(false)} />}
    </div>
  );
}

function Refunds({ payment }: { payment: Payment }) {
  const role = useRole();
  const [resolving, setResolving] = useState<Refund | null>(null);
  return (
    <Card>
      <CardHeader title="Refunds" />
      {payment.refunds.length === 0 ? (
        <EmptyState title="No refunds" />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Refund</TH>
              <TH>Status</TH>
              <TH className="text-right">Amount</TH>
              <TH>Reason</TH>
              <TH>By</TH>
              <TH>Asked for</TH>
              <TH>bKash refund id</TH>
            </tr>
          </THead>
          <TBody>
            {payment.refunds.map((refund) => (
              <tr key={refund.id}>
                <TD>#{refund.id}</TD>
                <TD className="space-y-2">
                  <StatusBadge status={refund.status} label={refund.status === 'SUCCEEDED' ? 'Paid back' : undefined} />
                  {refund.status === 'PENDING' && role === 'ADMIN' && (
                    <Button variant="secondary" size="sm" className="block" onClick={() => setResolving(refund)}>
                      Record result
                    </Button>
                  )}
                </TD>
                <TD className="text-right tabular-nums">{formatTk(refund.amountTk)}</TD>
                <TD className="max-w-xs whitespace-normal">
                  {refund.reason}
                  {refund.caseId && (
                    <>
                      {' '}
                      <a href={nasrinAppUrl(`/ops/cases/${refund.caseId}`)} target="_blank" rel="noreferrer" className="text-teal-800 underline underline-offset-2">
                        Case #{refund.caseId}
                      </a>
                    </>
                  )}
                  {refund.afterSettlement && <p className="text-xs text-slate-500">After the drop-off: the driver gives a part back.</p>}
                  {refund.failureReason && <p className="text-xs text-rose-700">{refund.failureReason}</p>}
                </TD>
                <TD>{refund.requestedBy === null ? 'Automatic' : `#${refund.requestedBy}`}</TD>
                <TD className="whitespace-nowrap">{formatDateTime(refund.createdAt)}</TD>
                <TD className="font-mono text-xs">{refund.providerRefundRef ?? '—'}</TD>
              </tr>
            ))}
          </TBody>
        </Table>
      )}
      {resolving && <ResolveRefundDialog refund={resolving} onClose={() => setResolving(null)} />}
    </Card>
  );
}

/** For a refund bKash never answered clearly: an Admin looks at the merchant portal and records what it shows. */
function ResolveRefundDialog({ refund, onClose }: { refund: Refund; onClose: () => void }) {
  const resolve = useResolveRefund();
  const [status, setStatus] = useState<'SUCCEEDED' | 'FAILED'>('SUCCEEDED');
  const [refundTrxId, setRefundTrxId] = useState('');
  const [note, setNote] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const trxId = status === 'SUCCEEDED' ? refundTrxId.trim() : '';
    resolve.mutate({ refundId: refund.id, status, note: note.trim(), ...(trxId ? { refundTrxId: trxId } : {}) }, { onSuccess: onClose });
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Refund #${refund.id} of ${formatTk(refund.amountTk)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={resolve.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="resolve-refund" loading={resolve.isPending} disabled={note.trim().length < 3}>
            Record
          </Button>
        </>
      }
    >
      <form id="resolve-refund" onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">Look the refund up in the bKash merchant portal first, then record what it shows. This cannot be undone.</p>
        <ErrorAlert error={resolve.error} title="Not recorded" />
        <Segmented
          name="refund-result"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'SUCCEEDED', label: 'bKash paid it back' },
            { value: 'FAILED', label: 'It was never paid' },
          ]}
        />
        {status === 'SUCCEEDED' && (
          <Field label="bKash refund id (optional)">
            <Input maxLength={100} value={refundTrxId} onChange={(event) => setRefundTrxId(event.target.value)} />
          </Field>
        )}
        <Field label="What the portal shows">
          <Textarea required minLength={3} maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
