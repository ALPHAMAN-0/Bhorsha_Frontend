'use client';

import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/feedback';
import { Field, FieldSet, Input, Segmented, Textarea } from '@/components/ui/field';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { useRole } from '@/features/identity/use-role';
import { UserRef } from '@/features/ops/user-ref';
import { formatDateTime, formatTk } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { useResolveRefund } from '../hooks';
import { PORTAL_NOTE_MAX, type Refund, REFUND_ID_MAX, type RefundStatus } from '../types';

const STATUS: Record<RefundStatus, string> = { PENDING: 'Waiting for bKash', SUCCEEDED: 'Paid back', FAILED: 'Not paid back' };

export function Refunds({ refunds }: { refunds: Refund[] }) {
  const admin = useRole() === 'ADMIN';
  const [resolving, setResolving] = useState<Refund | null>(null);
  return (
    <Card>
      <CardHeader title="Refunds" />
      {refunds.length === 0 ? (
        <EmptyState title="Nothing was paid back" />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Reason</TH>
              <TH>Amount</TH>
              <TH>By</TH>
              <TH>Asked for</TH>
              <TH>bKash refund id</TH>
              <TH>Status</TH>
              <TH>
                <span className="sr-only">Actions</span>
              </TH>
            </tr>
          </THead>
          <TBody>
            {refunds.map((refund) => (
              <tr key={refund.id}>
                <TD className="max-w-96 min-w-56 whitespace-normal">
                  <span className="block text-sm font-semibold break-words">{refund.reason}</span>
                  <span className="block text-muted">
                    Refund #{refund.id}
                    {refund.caseId && (
                      <>
                        , <TextLink href={`/ops/cases/${refund.caseId}`}>case #{refund.caseId}</TextLink>
                      </>
                    )}
                    {refund.afterSettlement && ', after the drop-off: the driver gives a part back'}
                  </span>
                  {refund.failureReason && <span className="block text-danger">{refund.failureReason}</span>}
                </TD>
                <TD className="font-semibold">{formatTk(refund.amountTk)}</TD>
                <TD>{refund.requestedBy === null ? 'Automatic' : <UserRef id={refund.requestedBy} />}</TD>
                <TD>{formatDateTime(refund.createdAt)}</TD>
                <TD>{refund.providerRefundRef ?? '—'}</TD>
                <TD>
                  <StatusBadge status={refund.status} label={STATUS[refund.status]} />
                </TD>
                <TD className="text-right">
                  {admin && refund.status === 'PENDING' && (
                    <Button variant="ghost" size="sm" aria-label={`Record the result of refund ${refund.id}`} onClick={() => setResolving(refund)}>
                      Record result
                    </Button>
                  )}
                </TD>
              </tr>
            ))}
          </TBody>
        </Table>
      )}
      {resolving && <ResolveRefund refund={resolving} onClose={() => setResolving(null)} />}
    </Card>
  );
}

/** For a refund that bKash never answered clearly: an Admin looks at the merchant portal and records what it shows. */
function ResolveRefund({ refund, onClose }: { refund: Refund; onClose: () => void }) {
  const resolve = useResolveRefund();
  const form = useForm(() => import('../forms').then((rules) => rules.resolveForm), { status: 'SUCCEEDED', refundTrxId: '', note: '' });
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Refund #${refund.id} of ${formatTk(refund.amountTk)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.busy}>
            Cancel
          </Button>
          <Button type="submit" form="resolve-refund" loading={form.busy}>
            Record
          </Button>
        </>
      }
    >
      <form
        id="resolve-refund"
        className="space-y-4"
        {...form.sendTo(async ({ status, refundTrxId, note }) => {
          await resolve.mutateAsync({ refundId: refund.id, status, note, ...(status === 'SUCCEEDED' && refundTrxId ? { refundTrxId } : {}) });
          onClose();
        })}
      >
        <p className="text-sm text-muted">Look the refund up in the bKash merchant portal first, then record what it shows. This cannot be undone.</p>
        <ErrorAlert error={form.error} title="Not recorded" />
        <FieldSet label="Result">
          <Segmented
            name="status"
            value={form.values.status}
            onChange={(status) => form.set('status', status)}
            options={[
              { value: 'SUCCEEDED', label: 'bKash paid it back' },
              { value: 'FAILED', label: 'It was never paid' },
            ]}
          />
        </FieldSet>
        {form.values.status === 'SUCCEEDED' && (
          <Field label="bKash refund id" hint="Optional" error={form.problem('refundTrxId')}>
            <Input maxLength={REFUND_ID_MAX} {...form.text('refundTrxId')} />
          </Field>
        )}
        <Field label="What the portal shows" error={form.problem('note')}>
          <Textarea required maxLength={PORTAL_NOTE_MAX} {...form.text('note')} />
        </Field>
      </form>
    </Dialog>
  );
}
