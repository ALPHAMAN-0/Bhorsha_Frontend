'use client';

import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/field';
import { TextLink } from '@/components/ui/text-link';
import { useRole } from '@/features/identity/use-role';
import { DAY_MS, dhakaDay, formatDay } from '@/features/ops/dates';
import { ListState } from '@/features/ops/list';
import { useRead } from '@/lib/api/use-read';
import { formatDateTime } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { mismatchMeaning } from '../filters';
import { useRunReconciliation } from '../hooks';
import { reconciliationsRead } from '../reads';
import type { Reconciliation } from '../types';

/** The nightly check of each day's payments against bKash and the ledger. Every mismatch needs a person. */
export function Reconciliations() {
  const role = useRole();
  const runs = useRead(reconciliationsRead);
  return (
    <Card>
      <CardHeader title="Nightly checks" description="Every night at 02:00 the payments of the day before are compared with bKash and the ledger" />
      {role === 'ADMIN' && <CheckDay />}
      <ListState
        query={runs}
        what="the checks"
        isEmpty={(items) => items.length === 0}
        empty={<EmptyState title="No checks yet" description="The first one runs tonight at 02:00." />}
      >
        {(items) => (
          <ul className="divide-y divide-line">
            {items.map((run) => (
              <Day key={run.id} run={run} />
            ))}
          </ul>
        )}
      </ListState>
    </Card>
  );
}

function Day({ run }: { run: Reconciliation }) {
  const summary = (
    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-note">
      <span className="text-sm font-semibold text-ink">{formatDay(run.date)}</span>
      <RunResult run={run} />
      <span className="text-muted">
        {run.paymentsChecked > 0 && `${run.paymentsChecked} ${run.paymentsChecked === 1 ? 'payment' : 'payments'}, `}
        checked {formatDateTime(run.finishedAt ?? run.startedAt)}
      </span>
    </span>
  );
  if (run.mismatches.length === 0) {
    return (
      <li className="py-3 pr-5 pl-11">
        {summary}
        {run.error && <p className="mt-1 text-note text-danger">{run.error}</p>}
      </li>
    );
  }
  return (
    <li className="px-5 py-3">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
          <ChevronRight className="mt-1 size-4 shrink-0 text-muted group-open:rotate-90" aria-hidden />
          {summary}
        </summary>
        <ul className="mt-3 ml-6 max-h-96 space-y-2 overflow-y-auto border-l-2 border-line pl-4 text-sm">
          {run.mismatches.map((mismatch, index) => (
            <li key={index}>
              <span className="font-semibold text-ink">{mismatchMeaning(mismatch.type)}</span>{' '}
              {mismatch.paymentId !== null && <TextLink href={`/ops/payments/${mismatch.paymentId}`}>Payment #{mismatch.paymentId}</TextLink>}
              <p className="text-note text-muted">{mismatch.detail}</p>
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

function RunResult({ run }: { run: Reconciliation }) {
  if (run.status !== 'DONE') return <StatusBadge status={run.status} tone={run.status === 'FAILED' ? 'red' : 'blue'} />;
  if (run.mismatchCount > 0) return <Badge tone="red">{run.mismatchCount} to look at</Badge>;
  return run.paymentsChecked > 0 ? <Badge tone="green">All matched</Badge> : <Badge>No payments</Badge>;
}

function CheckDay() {
  const check = useRunReconciliation();
  const [{ today, yesterday }] = useState(() => ({ today: dhakaDay(), yesterday: dhakaDay(Date.now() - DAY_MS) }));
  const form = useForm(() => import('../forms').then((rules) => rules.checkDayForm), { date: yesterday });
  const result = form.sent ? check.data : undefined;
  return (
    <CardBody className="space-y-3 border-b border-line">
      <form className="flex flex-wrap items-start gap-3" {...form.sendTo(({ date }) => check.mutateAsync(date))}>
        <Field label="Check a day again" error={form.problem('date')} className="w-60">
          <Input type="date" required max={today} {...form.text('date')} />
        </Field>
        <Button type="submit" variant="secondary" loading={form.busy} className="mt-7">
          Check now
        </Button>
      </form>
      <ErrorAlert error={form.error} title="The check did not run" />
      {result && (
        <Alert tone={result.mismatchCount > 0 ? 'warning' : 'success'}>
          {formatDay(result.date)}: {result.paymentsChecked} checked, {result.mismatchCount === 0 ? 'all matched.' : `${result.mismatchCount} to look at.`}
        </Alert>
      )}
    </CardBody>
  );
}
