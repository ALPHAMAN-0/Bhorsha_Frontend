'use client';

import { type FormEvent, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Textarea } from '@/components/ui/field';
import { Pagination } from '@/components/ui/table';
import { useMySuspensions } from '@/features/identity/hooks';
import { endedEarly } from '@/features/identity/suspensions';
import { formatDateTime } from '@/lib/format';
import { useAppealStrike, useMyStrikes } from '../hooks';
import { type MyStrike, TEXT_MAX } from '../types';
import { Suspensions } from './profile';

/** /account/strikes: strikes against me, an appeal for each, and past suspensions. */
export function MyStrikes() {
  const [page, setPage] = useState(1);
  const strikes = useMyStrikes(page);
  return (
    <div className="max-w-3xl space-y-6">
      <Suspensions />
      <Card>
        <CardHeader
          title="Your strikes"
          description="A strike follows a report that we upheld. Think it is wrong? Appeal it once: someone else than the person who issued it decides."
        />
        {strikes.isError ? (
          <CardBody>
            <ErrorAlert error={strikes.error} title="Your strikes did not load" />
          </CardBody>
        ) : strikes.isPending ? (
          <CardBody>
            <Skeleton className="h-24 w-full" />
          </CardBody>
        ) : strikes.data.items.length === 0 ? (
          <EmptyState title="You have no strikes" />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {strikes.data.items.map((strike) => (
                <StrikeRow key={strike.id} strike={strike} />
              ))}
            </ul>
            <Pagination {...strikes.data.meta} onPage={setPage} />
          </>
        )}
      </Card>
      <PastSuspensions />
    </div>
  );
}

function StrikeRow({ strike }: { strike: MyStrike }) {
  const [writing, setWriting] = useState(false);
  const { appeal } = strike;
  return (
    <li className="space-y-3 px-5 py-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words text-slate-900">{strike.reason}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatDateTime(strike.issued_at)}
            {strike.status === 'ACTIVE' && `, counts until ${formatDateTime(strike.expires_at)}`}
          </p>
        </div>
        <StatusBadge status={strike.status} />
      </div>
      {appeal ? (
        <div className="space-y-1 rounded-lg bg-slate-50 px-4 py-3">
          <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
            Your appeal
            <StatusBadge status={appeal.status} label={appeal.status === 'PENDING' ? 'Waiting for a decision' : undefined} />
          </p>
          <p className="break-words whitespace-pre-wrap text-slate-600">{appeal.statement}</p>
          {appeal.decision_reason && (
            <p className="break-words whitespace-pre-wrap text-slate-900">
              <span className="text-slate-500">Our answer, {formatDateTime(appeal.decided_at)}:</span> {appeal.decision_reason}
            </p>
          )}
        </div>
      ) : (
        strike.status === 'ACTIVE' &&
        (writing ? (
          <AppealForm strikeId={strike.id} onClose={() => setWriting(false)} />
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setWriting(true)}>
            Appeal this strike
          </Button>
        ))
      )}
    </li>
  );
}

function AppealForm({ strikeId, onClose }: { strikeId: number; onClose: () => void }) {
  const appeal = useAppealStrike();
  const [statement, setStatement] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    appeal.mutate({ strikeId, statement: statement.trim() });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Why is this strike wrong?" hint="You can appeal once, so tell us everything that matters.">
        <Textarea required rows={4} maxLength={TEXT_MAX} value={statement} onChange={(e) => setStatement(e.target.value)} />
      </Field>
      <ErrorAlert error={appeal.error} title="Your appeal was not sent" />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={appeal.isPending} disabled={!statement.trim()}>
          Send appeal
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={appeal.isPending} onClick={onClose}>
          Not now
        </Button>
      </div>
    </form>
  );
}

function PastSuspensions() {
  const past = useMySuspensions().data?.filter((suspension) => !suspension.active) ?? [];
  if (past.length === 0) return null;
  return (
    <Card>
      <CardHeader title="Past suspensions" />
      <ul className="divide-y divide-slate-100">
        {past.map((suspension) => {
          const early = endedEarly(suspension);
          return (
            <li key={suspension.id} className="px-5 py-4 text-sm">
              <p className="text-slate-900">
                {formatDateTime(suspension.startsAt)} to {formatDateTime(suspension.liftedAt ?? suspension.endsAt)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                For {suspension.strikeCount} strikes that counted{early && `. It ended early: ${early}`}.
              </p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
