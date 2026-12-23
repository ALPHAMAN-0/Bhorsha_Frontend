'use client';

import { type FormEvent, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { formatTk } from '@/lib/format';
import { positiveInt } from '@/lib/query-params';
import { refundableTk, refundProblem } from '../filters';
import { useRefundPayment } from '../hooks';
import type { Payment } from '../types';

/** Gives back all or part of a payment (Support and Admin). */
export function RefundDialog({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const refund = useRefundPayment(payment.id);
  const refundable = refundableTk(payment);
  const [amount, setAmount] = useState(String(refundable));
  const [reason, setReason] = useState('');
  const [caseId, setCaseId] = useState('');
  const problem = refundProblem(amount, refundable);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (problem) return;
    refund.mutate({ amountTk: Number(amount), reason: reason.trim(), caseId: positiveInt(caseId) }, { onSuccess: onClose });
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Refund payment #${payment.id}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={refund.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="refund" variant="danger" loading={refund.isPending} disabled={problem !== null || reason.trim().length < 3}>
            Refund {problem ? '' : formatTk(Number(amount))}
          </Button>
        </>
      }
    >
      <form id="refund" onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">
          The money goes back to the bKash account that paid. After the drop-off it comes out of the commission and the driver&apos;s
          earnings, in the same parts as the fare.
        </p>
        <ErrorAlert error={refund.error} title="The refund was refused" />
        <Field label="Amount in Tk" hint={`Up to ${formatTk(refundable)}`} error={problem ?? undefined}>
          <Input inputMode="decimal" required value={amount} aria-invalid={problem !== null} onChange={(event) => setAmount(event.target.value)} />
        </Field>
        <Field label="Reason" hint="The payer sees the refund; the reason stays in the records.">
          <Textarea required minLength={3} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
        <Field label="Case number (optional)">
          <Input inputMode="numeric" pattern="[0-9]*" value={caseId} onChange={(event) => setCaseId(event.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
