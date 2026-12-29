'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Field, Segmented, Textarea } from '@/components/ui/field';
import { useSession } from '@/features/identity/hooks';
import { appealDecisionSchema } from '@/features/cases/validation';
import { ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { formatDateTime } from '@/lib/format';
import { MAX_ROWS } from '@/features/cases/api';
import { useAppeals, useDecideAppeal } from '@/features/cases/hooks';
import { appealBlock, type AppealFilters, appealFiltersToSearch, parseAppealFilters, strikeState } from '@/features/cases/strikes';
import type { AppealWithStrike } from '@/features/cases/types';

const TABS: ReadonlyArray<{ value: AppealFilters['status']; label: string }> = [
  { value: 'PENDING', label: 'Waiting' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'ALL', label: 'All' },
];

/** What the last decision did. Kept above the list, because the decided appeal leaves it. */
type Decided = { id: number; status: 'ACCEPTED' | 'REJECTED' };

export function OpsAppeals() {
  const [{ status }, change] = useUrlFilters(parseAppealFilters, appealFiltersToSearch);
  const appeals = useAppeals(status === 'ALL' ? undefined : status);
  const [decided, setDecided] = useState<Decided | null>(null);
  return (
    <div className="space-y-4">
      <Segmented name="appeal-status" value={status} options={TABS} onChange={(next) => change({ status: next })} />
      {decided && (
        <Alert tone="success">
          Appeal #{decided.id} {decided.status === 'ACCEPTED' ? 'accepted: the strike no longer counts.' : 'rejected: the strike stays.'}
        </Alert>
      )}
      <ListState
        query={appeals}
        what="the appeals"
        isEmpty={(items) => items.length === 0}
        empty={
          <Card>
            <EmptyState title={status === 'PENDING' ? 'No appeal is waiting' : 'No appeals here'} />
          </Card>
        }
      >
        {(items) => (
          <>
            {/* The API sends the newest first; whoever has waited longest comes first in the queue. */}
            {(status === 'PENDING' ? [...items].reverse() : items).map((appeal) => (
              <AppealCard key={appeal.id} appeal={appeal} onDecided={setDecided} />
            ))}
            {items.length >= MAX_ROWS && <p className="text-xs text-slate-500">Only the newest {MAX_ROWS} are shown.</p>}
          </>
        )}
      </ListState>
    </div>
  );
}

function AppealCard({ appeal, onDecided }: { appeal: AppealWithStrike; onDecided: (decided: Decided) => void }) {
  const { strike } = appeal;
  const state = strikeState(strike);
  return (
    <Card>
      <CardHeader
        actions={<Link href={`/ops/appeals/${appeal.id}`} className="text-xs font-medium text-teal-800 hover:underline">Open review</Link>}
        title={
          <span className="flex flex-wrap items-center gap-2">
            Appeal #{appeal.id} <StatusBadge status={appeal.status} tone={appeal.status === 'ACCEPTED' ? 'green' : appeal.status === 'REJECTED' ? 'gray' : undefined} />
          </span>
        }
        description={
          <>
            By <UserRef id={strike.user_id} /> on {formatDateTime(appeal.created_at)}
          </>
        }
      />
      <CardBody className="grid gap-5 md:grid-cols-2">
        <section>
          <h3 className="text-xs font-medium tracking-wide text-slate-500 uppercase">What the user says</h3>
          <p className="mt-1 text-sm break-words whitespace-pre-line text-slate-900">{appeal.statement}</p>
        </section>
        <section>
          <h3 className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-slate-500 uppercase">
            Strike #{strike.id} <StatusBadge status={state} />
          </h3>
          <p className="mt-1 text-sm break-words text-slate-900">{strike.reason}</p>
          <p className="mt-1 text-xs text-slate-500">
            Issued by user #{strike.issued_by} on {formatDateTime(strike.issued_at)} from{' '}
            <Link href={`/ops/cases/${strike.case_id}`} className="text-teal-800 underline underline-offset-2">
              case #{strike.case_id}
            </Link>
          </p>
        </section>
      </CardBody>
      <CardBody className="border-t border-slate-100">
        {appeal.status === 'PENDING' ? (
          <Decision appeal={appeal} onDecided={onDecided} />
        ) : (
          <p className="text-sm text-slate-700">
            <span className="break-words">{appeal.decision_reason}</span>
            <span className="mt-0.5 block text-xs text-slate-500">
              {appeal.status === 'ACCEPTED' ? 'Accepted' : 'Rejected'} by user #{appeal.decided_by} on {formatDateTime(appeal.decided_at)}
            </span>
          </p>
        )}
      </CardBody>
    </Card>
  );
}

function Decision({ appeal, onDecided }: { appeal: AppealWithStrike; onDecided: (decided: Decided) => void }) {
  const { data: me } = useSession();
  const decide = useDecideAppeal();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const blocked = appealBlock(appeal, me?.id);
  if (blocked) return <Alert tone="info">{blocked}</Alert>;

  const strikeGone = appeal.strike.status !== 'ACTIVE';
  const send = (status: Decided['status']) => {
    const parsed = appealDecisionSchema.safeParse({ decisionReason: reason });
    if (!parsed.success) { setReasonError(parsed.error.issues[0]?.message ?? 'Check the decision reason.'); return; }
    setReasonError('');
    decide.mutate({ id: appeal.id, status, decisionReason: parsed.data.decisionReason }, { onSuccess: () => onDecided({ id: appeal.id, status }) });
  };
  const sending = decide.isPending ? decide.variables.status : null;

  return (
    <div className="space-y-3">
      <Field label="Reason for your decision" hint={reasonError ? undefined : 'The user sees this.'} error={reasonError}>
        <Textarea rows={2} maxLength={4000} value={reason} disabled={decide.isPending} aria-invalid={!!reasonError} onChange={(event) => { setReason(event.target.value); setReasonError(''); }} />
      </Field>
      <ErrorAlert error={decide.error} title="The decision was refused" />
      <div className="flex flex-wrap gap-2">
        <Button loading={sending === 'ACCEPTED'} disabled={!reason.trim() || decide.isPending || strikeGone} onClick={() => send('ACCEPTED')}>
          Accept the appeal
        </Button>
        <Button variant="secondary" loading={sending === 'REJECTED'} disabled={!reason.trim() || decide.isPending} onClick={() => send('REJECTED')}>
          Reject the appeal
        </Button>
      </div>
      <p className="text-xs text-slate-500">
        {strikeGone
          ? 'The strike is no longer active, so there is nothing left to accept: this appeal can only be closed by rejecting it.'
          : 'Accepting removes the strike, and ends the suspension if fewer than three are left. Rejecting makes it count again, which can suspend the user.'}
      </p>
    </div>
  );
}
