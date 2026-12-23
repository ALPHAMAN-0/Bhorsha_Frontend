'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/field';
import { useRole } from '@/features/identity/use-role';
import { DAY_MS, dhakaDay, formatDay } from '@/features/ops/dates';
import { ListState } from '@/features/ops/list';
import { formatDateTime } from '@/lib/format';
import { mismatchMeaning } from '../filters';
import { useReconciliations, useRunReconciliation } from '../hooks';
import type { Reconciliation } from '../types';

/** The nightly check of each day's payments against bKash and the ledger. Every mismatch needs a person. */
export function Reconciliations() {
  const role = useRole();
  const runs = useReconciliations();
  return (
    <Card>
      <CardHeader title="Nightly checks" description="Every night at 02:00 the payments of the day before are compared with bKash and the ledger." />
      {role === 'ADMIN' && <RunCheck />}
      <ListState
        query={runs}
        what="the checks"
        isEmpty={(items) => items.length === 0}
        empty={<EmptyState title="No checks yet" description="The first one runs tonight at 02:00." />}
      >
        {(items) => (
          <ul className="divide-y divide-slate-100">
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
    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="font-medium text-slate-900">{formatDay(run.date)}</span>
      <RunResult run={run} />
      <span className="text-slate-500">
        {run.paymentsChecked > 0 && `${run.paymentsChecked} ${run.paymentsChecked === 1 ? 'payment' : 'payments'}, `}
        checked {formatDateTime(run.finishedAt ?? run.startedAt)}
      </span>
    </span>
  );
  if (run.mismatches.length === 0) {
    return (
      <li className="py-3 pr-5 pl-11">
        {summary}
        {run.error && <p className="mt-1 text-xs text-rose-700">{run.error}</p>}
      </li>
    );
  }
  return (
    <li className="px-5 py-3">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 [&::-webkit-details-marker]:hidden">
          <ChevronRight className="mt-0.5 size-4 shrink-0 text-slate-500 group-open:rotate-90" aria-hidden />
          {summary}
        </summary>
        <ul className="mt-3 ml-6 max-h-96 space-y-2 overflow-y-auto border-l-2 border-slate-200 pl-4 text-sm">
          {run.mismatches.map((mismatch, index) => (
            <li key={index}>
              <span className="font-medium text-slate-900">{mismatchMeaning(mismatch.type)}</span>{' '}
              {mismatch.paymentId !== null && (
                <Link href={`/ops/payments/${mismatch.paymentId}`} className="text-teal-800 underline underline-offset-2">
                  Payment #{mismatch.paymentId}
                </Link>
              )}
              <p className="text-xs text-slate-500">{mismatch.detail}</p>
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

function RunCheck() {
  const run = useRunReconciliation();
  const [day, setDay] = useState(() => dhakaDay(Date.now() - DAY_MS));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    run.mutate(day);
  };
  return (
    <CardBody className="space-y-3 border-b border-slate-100">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <Field label="Check a day again" className="w-44">
          <Input type="date" required max={dhakaDay()} value={day} onChange={(event) => setDay(event.target.value)} />
        </Field>
        <Button type="submit" variant="secondary" loading={run.isPending}>
          Check now
        </Button>
      </form>
      <ErrorAlert error={run.error} title="The check did not run" />
      {run.isSuccess && (
        <Alert tone={run.data.mismatchCount > 0 ? 'warning' : 'success'}>
          {formatDay(run.data.date)}: {run.data.paymentsChecked} checked, {run.data.mismatchCount === 0 ? 'all matched.' : `${run.data.mismatchCount} to look at.`}
        </Alert>
      )}
    </CardBody>
  );
}
