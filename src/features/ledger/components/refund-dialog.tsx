'use client';

import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { formatTk } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { refundableTk } from '../filters';
import { overTheRest, REFUND_REASON_MAX, refundForm } from '../forms';
import { useRefundPayment } from '../hooks';
import type { Payment } from '../types';

/** Gives back all or part of a payment (Support and Admin). */
export function RefundDialog({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const refund = useRefundPayment(payment.id);
  // What is left when the dialog opens. If somebody else is quicker, the API says how much is left then.
  const [refundable] = useState(() => refundableTk(payment));
  const [schema] = useState(() => refundForm(refundable));
  const form = useForm(schema, { amountTk: String(refundable), reason: '', caseId: '' });
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Refund payment #${payment.id}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.busy}>
            Cancel
          </Button>
          <Button type="submit" form="refund" variant="danger" loading={form.busy}>
            Refund
          </Button>
        </>
      }
    >
      <form
        id="refund"
        className="space-y-4"
        {...form.sendTo(async (input) => {
          await refund.mutateAsync(input).catch((refusal: unknown) => Promise.reject(overTheRest(refusal)));
          onClose();
        })}
      >
        <p className="text-sm text-muted">
          The money goes back to the bKash account that paid. After the drop-off it comes out of the commission and the driver&apos;s
          earnings, in the same parts as the fare.
        </p>
        <ErrorAlert error={form.error} title="The refund was refused" />
        <Field label="Amount (Tk)" hint={`Up to ${formatTk(refundable)}`} error={form.problem('amountTk')}>
          <Input inputMode="decimal" required {...form.text('amountTk')} />
        </Field>
        <Field label="Reason" hint="The payer sees the refund; the reason stays in the records" error={form.problem('reason')}>
          <Textarea required maxLength={REFUND_REASON_MAX} {...form.text('reason')} />
        </Field>
        <Field label="Case number" hint="Optional" error={form.problem('caseId')}>
          <Input inputMode="numeric" {...form.text('caseId')} />
        </Field>
      </form>
    </Dialog>
  );
}
