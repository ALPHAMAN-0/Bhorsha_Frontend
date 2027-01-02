'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Textarea } from '@/components/ui/field';
import { PageHeader } from '@/components/layout/page-header';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useAppeals, useDecideAppeal } from '@/features/cases/hooks';
import { appealBlock, strikeState } from '@/features/cases/strikes';
import type { AppealWithStrike } from '@/features/cases/types';
import { useSession } from '@/features/identity/hooks';
import { appealDecisionSchema } from '@/features/cases/validation';

export type AppealRideRow = {
  ride: number;
  pickup: string;
  driverStopped: string;
  cancelledAfter: string;
  driverWaited: string;
};

export type AppealDetailPreviewData = {
  appeal: AppealWithStrike;
  appellantName: string;
  issuerName: string;
  hoursLeft: number;
  strikeExplanation: string;
  sentLabel: string;
  waitingLabel: string;
  rides: AppealRideRow[];
  decisionReason: string;
};

let clockSnapshot = 0;

function subscribeToClock(onChange: () => void) {
  clockSnapshot = Date.now();
  const timer = window.setInterval(() => {
    clockSnapshot = Date.now();
    onChange();
  }, 60_000);
  return () => window.clearInterval(timer);
}

function getClockSnapshot() {
  return clockSnapshot;
}

function getServerClockSnapshot() {
  return 0;
}

export function AppealDetail({ id, previewData }: { id: number; previewData?: AppealDetailPreviewData }) {
  const query = useAppeals(undefined, !previewData);
  const appeal = previewData?.appeal ?? query.data?.find((item) => item.id === id);
  const { data: me, isPending: sessionPending } = useSession(!previewData);
  const now = useSyncExternalStore(subscribeToClock, getClockSnapshot, getServerClockSnapshot);

  if (!previewData && query.isPending) return <div className="space-y-4" aria-busy><Skeleton className="h-12 w-2/3" /><Skeleton className="h-52 w-full" /><Skeleton className="h-48 w-full" /></div>;
  if (!appeal) return <Card><CardBody><EmptyState title="Appeal not found" description="It may have been decided already or is not in the latest appeal list." /></CardBody></Card>;

  const appellantName = previewData?.appellantName ?? `User #${appeal.strike.user_id}`;
  const issuerName = previewData?.issuerName ?? `User #${appeal.strike.issued_by}`;
  const hoursLeft = previewData?.hoursLeft ?? (now === 0 ? 72 : Math.max(0, Math.ceil((Date.parse(appeal.created_at) + 72 * 60 * 60 * 1000 - now) / 3_600_000)));

  return (
    <div>
      <PageHeader
        back={{ href: previewData ? '/preview/strikes' : '/ops/appeals', label: 'Strikes and appeals' }}
        title={`Appeal from ${appellantName}`}
        description={`Strike ${appeal.strike_id}, given by ${issuerName} on ${formatDay(appeal.strike.issued_at)}`}
        actions={<Badge tone={hoursLeft <= 24 ? 'amber' : 'green'}>• {hoursLeft}h left</Badge>}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl"><CardBody className="p-4 sm:p-5">
          <h2 className="text-sm font-medium text-slate-900">Why the strike was given</h2>
          <p className="mt-2 min-h-12 text-[13px] leading-5 text-slate-700">{previewData?.strikeExplanation ?? appeal.strike.reason}</p>
          <dl className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
            <Fact label="Officer" value={issuerName} />
            <Fact label="Linked case" value={<Link href={`${previewData ? '/preview' : '/ops'}/cases/${appeal.strike.case_id}`} className="font-medium text-slate-900 hover:text-teal-800">Case {appeal.strike.case_id}</Link>} />
            <Fact label="Ends by itself on" value={formatDay(appeal.strike.expires_at)} />
          </dl>
        </CardBody></Card>
        <Card className="rounded-2xl"><CardBody className="p-4 sm:p-5">
          <h2 className="text-sm font-medium text-slate-900">What {appellantName.split(' ')[0]} says</h2>
          <p className="mt-2 min-h-12 text-[13px] leading-5 text-slate-700">{appeal.statement}</p>
          <dl className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
            <Fact label="Sent" value={previewData?.sentLabel ?? formatDay(appeal.created_at)} />
            <Fact label="While waiting" value={previewData?.waitingLabel ?? 'The strike does not count'} />
          </dl>
        </CardBody></Card>
      </div>

      <section className="mt-5">
        <h2 className="mb-2 text-sm font-medium text-slate-900">The four rides</h2>
        <Card className="overflow-hidden rounded-2xl">
          {previewData?.rides.length ? <div className="overflow-x-auto"><Table><THead><tr><TH>Ride</TH><TH>Pickup</TH><TH>Driver stopped</TH><TH>Cancelled after</TH><TH>Driver waited</TH><TH><span className="sr-only">Action</span></TH></tr></THead><TBody>
            {previewData.rides.map((ride) => <tr key={ride.ride}><TD>Ride {ride.ride}</TD><TD>{ride.pickup}</TD><TD>{ride.driverStopped}</TD><TD>{ride.cancelledAfter}</TD><TD>{ride.driverWaited}</TD><TD><Link href={previewData ? '/preview/cases/3' : `/ops/cases/${appeal.strike.case_id}`} className="font-medium text-teal-700 hover:underline">View</Link></TD></tr>)}
          </TBody></Table></div> : <div className="px-4 py-5 text-xs text-slate-500">Ride-by-ride pickup evidence is not included in the current appeal response.</div>}
        </Card>
      </section>

      <Card className="mt-5 rounded-2xl"><CardBody className="p-4 sm:p-5">
        <h2 className="text-sm font-medium text-slate-900">Your decision</h2>
        {previewData ? <PreviewDecision reason={previewData.decisionReason} /> : <LiveDecision appeal={appeal} meId={me?.id} sessionPending={sessionPending} />}
      </CardBody></Card>
    </div>
  );
}

function LiveDecision({ appeal, meId, sessionPending }: { appeal: AppealWithStrike; meId?: number; sessionPending: boolean }) {
  const decide = useDecideAppeal();
  const [reason, setReason] = useState(appeal.decision_reason ?? '');
  const [reasonError, setReasonError] = useState('');
  const blocked = appeal.status === 'PENDING' ? appealBlock(appeal, meId) : null;
  const strikeGone = strikeState(appeal.strike) !== 'ACTIVE';
  const send = (status: 'ACCEPTED' | 'REJECTED') => {
    const parsed = appealDecisionSchema.safeParse({ decisionReason: reason });
    if (!parsed.success) { setReasonError(parsed.error.issues[0]?.message ?? 'Check the decision reason.'); return; }
    setReasonError('');
    decide.mutate({ id: appeal.id, status, decisionReason: parsed.data.decisionReason });
  };

  if (appeal.status !== 'PENDING') return <Alert tone={appeal.status === 'ACCEPTED' ? 'success' : 'info'}>This appeal was {appeal.status.toLowerCase()}. {appeal.decision_reason}</Alert>;
  if (sessionPending) return <p className="text-sm text-slate-500">Loading your support account…</p>;
  if (meId === undefined) return <Alert tone="info">Your support account could not be loaded. Sign in again before deciding this appeal.</Alert>;
  if (blocked) return <Alert tone="info">{blocked}</Alert>;

  return <div className="mt-3 space-y-3">
    <Field label="Reason, the rider will see this" error={reasonError}><Textarea rows={2} maxLength={4000} value={reason} disabled={decide.isPending} aria-invalid={!!reasonError} onChange={(event) => { setReason(event.target.value); setReasonError(''); }} /></Field>
    <ErrorAlert error={decide.error} title="The decision was refused" />
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="secondary" className="min-w-40 rounded-full" disabled={!reason.trim() || decide.isPending} loading={decide.isPending && decide.variables?.status === 'REJECTED'} onClick={() => send('REJECTED')}>Reject, keep strike</Button>
      <Button className="min-w-48 rounded-full" disabled={!reason.trim() || decide.isPending || strikeGone} loading={decide.isPending && decide.variables?.status === 'ACCEPTED'} onClick={() => send('ACCEPTED')}>Accept and remove strike</Button>
    </div>
    {strikeGone && <p className="text-xs text-amber-800">This strike is no longer active, so it cannot be removed by accepting the appeal.</p>}
  </div>;
}

function PreviewDecision({ reason }: { reason: string }) {
  const [value, setValue] = useState(reason);
  const [reasonError, setReasonError] = useState('');
  const [message, setMessage] = useState('');

  function previewDecision(status: 'ACCEPTED' | 'REJECTED') {
    const parsed = appealDecisionSchema.safeParse({ decisionReason: value });
    if (!parsed.success) {
      setReasonError(parsed.error.issues[0]?.message ?? 'Check the decision reason.');
      setMessage('');
      return;
    }

    setReasonError('');
    setMessage(status === 'ACCEPTED'
      ? 'Appeal accepted in preview. The strike was not changed.'
      : 'Appeal rejected in preview. The strike remains active.');
  }

  return <div className="mt-3 space-y-3">
    <Field label="Reason, Sadia will see this" error={reasonError}><Textarea rows={2} value={value} aria-invalid={!!reasonError} onChange={(event) => { setValue(event.target.value); setReasonError(''); setMessage(''); }} /></Field>
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="secondary" className="min-w-40 rounded-full" disabled={!value.trim()} onClick={() => previewDecision('REJECTED')}>Reject, keep strike</Button>
      <Button className="min-w-48 rounded-full" disabled={!value.trim()} onClick={() => previewDecision('ACCEPTED')}>Accept and remove strike</Button>
    </div>
    <p role={message ? 'status' : undefined} className="text-right text-[11px] text-slate-500">{message || 'Preview only · Decisions are not saved'}</p>
  </div>;
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return <div className="flex items-center justify-between gap-4"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium text-slate-900">{value}</dd></div>;
}

function formatDay(value: string) {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' });
}
