'use client';

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { DownloadButton } from '@/components/ui/download-button';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useSession } from '@/features/identity/hooks';
import { ApiError } from '@/lib/api/errors';
import { formatDateTime, formatTk, humanize } from '@/lib/format';
import { evidencePackUrl } from '../evidence';
import {
  useCase,
  useCaseLogs,
  useCreateStrike,
  useDecideAppeal,
  useStrikesOfUser,
  useUpdateCase,
} from '../hooks';
import { CLOSED_CASE_STATUSES, type CaseLogEntry, type CaseStatus, type SupportCase } from '../types';
import { CaseEvidence } from './case-evidence';

/**
 * A success message that takes focus when it appears. After an action the button
 * that was clicked often becomes disabled or disappears, and focus would fall to
 * the body; the message (a status region) is read out and keyboard users keep their place.
 */
function SuccessMessage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} tabIndex={-1} className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
      <Alert tone="success">{children}</Alert>
    </div>
  );
}

export function CaseDetail({ id }: { id: number }) {
  const { data: item, error, isPending, refetch } = useCase(id);

  if (isPending) {
    return (
      <div className="space-y-4" aria-busy>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }
  if (error || !item) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <div className="space-y-3">
        <ErrorAlert error={error} title={missing ? 'Case not found' : 'Could not load the case'} />
        {!missing && (
          <Button variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CaseFacts item={item} />
      <CaseEvidence caseId={item.id} canAdd={!CLOSED_CASE_STATUSES.includes(item.status)} />
      <CaseActions item={item} />
      <CaseStrikes item={item} />
      <CaseLog id={item.id} />
    </div>
  );
}

function CaseFacts({ item }: { item: SupportCase }) {
  const { data: me } = useSession();
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            Case #{item.id} <StatusBadge status={item.status} /> <Badge>{humanize(item.type)}</Badge>
          </span>
        }
        actions={
          <>
            {item.ride_id && (
              <ButtonLink href={`/ops/dispatch?rideId=${item.ride_id}`} variant="secondary" size="sm">
                Dispatch for ride #{item.ride_id}
              </ButtonLink>
            )}
            <DownloadButton url={evidencePackUrl(item.id)} fileName={`case-${item.id}-evidence-pack.pdf`}>
              Evidence pack
            </DownloadButton>
          </>
        }
      />
      <CardBody className="space-y-4">
        <p className="text-sm whitespace-pre-wrap text-slate-800">{item.description}</p>
        <DetailList
          items={[
            { label: 'Reporter', value: `User #${item.reporter_id}` },
            { label: 'Reported person', value: item.subject_id ? `User #${item.subject_id}` : '—' },
            { label: 'Ride', value: item.ride_id ? `#${item.ride_id}` : '—' },
            { label: 'Assigned to', value: item.assigned_to === null ? 'Nobody yet' : item.assigned_to === me?.id ? 'Me' : `Officer #${item.assigned_to}` },
            { label: 'Amount claimed', value: item.amount_claimed_tk === null ? '—' : formatTk(Number(item.amount_claimed_tk)) },
            { label: 'Opened', value: formatDateTime(item.created_at) },
            { label: 'Resolution', value: item.resolution ?? '—' },
            { label: 'Resolved', value: formatDateTime(item.resolved_at) },
          ]}
        />
      </CardBody>
    </Card>
  );
}

/** Statuses an open case can move to (trust/cases.service.ts, transitions). */
const NEXT_STATUSES: Record<string, CaseStatus[]> = {
  OPEN: ['UNDER_REVIEW', 'UPHELD', 'DISMISSED', 'WITHDRAWN'],
  UNDER_REVIEW: ['UPHELD', 'DISMISSED', 'WITHDRAWN'],
};

function CaseActions({ item }: { item: SupportCase }) {
  const { data: me } = useSession();
  const update = useUpdateCase(item.id);
  const [chosen, setStatus] = useState<CaseStatus | ''>('');
  const [resolution, setResolution] = useState('');
  const closed = CLOSED_CASE_STATUSES.includes(item.status);
  const options = NEXT_STATUSES[item.status] ?? [];
  // The case may move on (assigned, reviewed elsewhere) while the form is open:
  // a choice that is no longer offered counts as none, so Save cannot send it.
  const status = chosen !== '' && options.includes(chosen) ? chosen : '';
  const needsResolution = status === 'UPHELD' || status === 'DISMISSED';

  if (closed) {
    return (
      <Alert tone="info" title="This case is closed">
        A case that is upheld, dismissed or withdrawn can no longer change.
      </Alert>
    );
  }

  const assignToMe = () => {
    if (!me) return;
    // Taking an open case also starts the review, as in the API's own example.
    update.mutate({ assignedTo: me.id, ...(item.status === 'OPEN' ? { status: 'UNDER_REVIEW' as const } : {}) });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!status) return;
    update.mutate(
      { status, ...(resolution.trim() ? { resolution: resolution.trim() } : {}) },
      { onSuccess: () => { setStatus(''); setResolution(''); } },
    );
  };

  return (
    <Card>
      <CardHeader title="Actions" description="The API decides who may do what: if it refuses, its reason is shown here." />
      <CardBody className="space-y-5">
        {update.error && <ErrorAlert error={update.error} title="The change was refused" />}
        {update.isSuccess && !update.isPending && <SuccessMessage>Saved.</SuccessMessage>}

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={assignToMe} loading={update.isPending} disabled={!me || item.assigned_to === me.id}>
            {item.assigned_to === me?.id ? 'Assigned to you' : 'Assign to me'}
          </Button>
          {item.assigned_to !== null && item.assigned_to !== me?.id && (
            <span className="text-sm text-slate-600">Currently with officer #{item.assigned_to}.</span>
          )}
        </div>

        <form onSubmit={submit} className="space-y-3 border-t border-slate-100 pt-4">
          <Field label="Change status" className="max-w-xs">
            <Select value={status} onChange={(event) => setStatus(event.target.value as CaseStatus | '')}>
              <option value="">Choose a status</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {humanize(option)}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Resolution"
            hint={needsResolution ? 'Required to uphold or dismiss, and the case must be assigned.' : 'Optional until the case is resolved.'}
          >
            <Textarea value={resolution} maxLength={4000} required={needsResolution} onChange={(event) => setResolution(event.target.value)} />
          </Field>
          <Button type="submit" variant="secondary" disabled={!status} loading={update.isPending}>
            Save status
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function CaseStrikes({ item }: { item: SupportCase }) {
  const userId = item.subject_id;
  const strikes = useStrikesOfUser(userId);
  const create = useCreateStrike(userId ?? 0);
  const [reason, setReason] = useState('');
  const own = (strikes.data ?? []).filter((strike) => strike.case_id === item.id);
  const live = own.some((strike) => strike.status === 'ACTIVE');

  return (
    <Card>
      <CardHeader title="Strikes" description="A strike can only come from an upheld case, against its reported person." />
      {userId === null ? (
        <EmptyState title="No reported person" description="This case names nobody, so it cannot lead to a strike." />
      ) : strikes.isPending ? (
        <CardBody>
          <Skeleton className="h-10 w-full" />
        </CardBody>
      ) : strikes.error ? (
        <CardBody>
          <ErrorAlert error={strikes.error} title="Could not load the strikes" />
        </CardBody>
      ) : (
        <>
          {own.length === 0 ? (
            <EmptyState title="No strike for this case" />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Strike</TH>
                  <TH>Status</TH>
                  <TH>Reason</TH>
                  <TH>Issued by</TH>
                  <TH>Expires</TH>
                </tr>
              </THead>
              <TBody>
                {own.map((strike) => (
                  <tr key={strike.id}>
                    <TD>#{strike.id}</TD>
                    <TD>
                      <StatusBadge status={strike.status} />
                    </TD>
                    <TD className="max-w-xs">{strike.reason}</TD>
                    <TD>Officer #{strike.issued_by}</TD>
                    <TD>{formatDateTime(strike.expires_at)}</TD>
                  </tr>
                ))}
              </TBody>
            </Table>
          )}
          <CardBody className="space-y-4 border-t border-slate-100">
            {create.isSuccess && !create.isPending && <SuccessMessage>Strike issued.</SuccessMessage>}
            {item.status === 'UPHELD' && !live && (
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  create.mutate({ caseId: item.id, userId, reason: reason.trim() }, { onSuccess: () => setReason('') });
                }}
              >
                {create.error && <ErrorAlert error={create.error} title="The strike was refused" />}
                <Field label={`Issue a strike against user #${userId}`}>
                  <Input value={reason} required maxLength={2000} onChange={(event) => setReason(event.target.value)} />
                </Field>
                <Button type="submit" variant="danger" loading={create.isPending} disabled={!reason.trim()}>
                  Issue strike
                </Button>
              </form>
            )}
            <AppealDecision userId={userId} />
          </CardBody>
        </>
      )}
    </Card>
  );
}

/** The API has no list of appeals, so an officer decides one by id (the struck user sends the id along with the appeal). */
function AppealDecision({ userId }: { userId: number | null }) {
  const decide = useDecideAppeal(userId);
  const [appealId, setAppealId] = useState('');
  const [status, setStatus] = useState<'ACCEPTED' | 'REJECTED'>('ACCEPTED');
  const [reason, setReason] = useState('');

  return (
    <form
      className="space-y-3 border-t border-slate-100 pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        decide.mutate({ id: Number(appealId), status, decisionReason: reason.trim() }, { onSuccess: () => { setAppealId(''); setReason(''); } });
      }}
    >
      <h3 className="text-sm font-semibold text-slate-900">Decide an appeal</h3>
      <p className="text-xs text-slate-500">The officer who issued the strike cannot decide its appeal; the API will refuse it.</p>
      {decide.error && <ErrorAlert error={decide.error} title="The decision was refused" />}
      {decide.isSuccess && !decide.isPending && (
        <SuccessMessage>Appeal {decide.data.status === 'ACCEPTED' ? 'accepted: the strike is overturned' : 'rejected'}.</SuccessMessage>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Appeal id" className="w-32">
          <Input inputMode="numeric" pattern="[0-9]+" required value={appealId} onChange={(event) => setAppealId(event.target.value)} />
        </Field>
        <Field label="Decision" className="w-40">
          <Select value={status} onChange={(event) => setStatus(event.target.value as 'ACCEPTED' | 'REJECTED')}>
            <option value="ACCEPTED">Accept</option>
            <option value="REJECTED">Reject</option>
          </Select>
        </Field>
        <Field label="Reason" className="min-w-56 flex-1">
          <Input value={reason} required maxLength={4000} onChange={(event) => setReason(event.target.value)} />
        </Field>
        <Button type="submit" variant="secondary" loading={decide.isPending} disabled={!appealId || !reason.trim()}>
          Decide
        </Button>
      </div>
    </form>
  );
}

const PARTY_TONE = { REPORTER: 'blue', SUBJECT: 'amber', OTHER: 'gray' } as const;

function CaseLog({ id }: { id: number }) {
  const [all, setAll] = useState(false);
  const logs = useCaseLogs(id, all);

  return (
    <Card>
      <CardHeader
        title="What happened in the app"
        description="Requests about the ride and by the reporter in the 24 hours before the report, oldest first."
        actions={
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="size-4 accent-teal-700" checked={all} onChange={(event) => setAll(event.target.checked)} />
            Include successful reads
          </label>
        }
      />
      {logs.isPending ? (
        <CardBody>
          <Skeleton className="h-24 w-full" />
        </CardBody>
      ) : logs.error ? (
        <CardBody>
          <ErrorAlert error={logs.error} title="Could not load the log" />
        </CardBody>
      ) : logs.data.items.length === 0 ? (
        <EmptyState title="Nothing logged" description="No requests match this case in the retained window." />
      ) : (
        <>
          {logs.data.meta?.more && (
            <div className="px-5 pt-4">
              <Alert tone="info">Older activity exists that is not shown; the newest {logs.data.meta.limit} rows are listed.</Alert>
            </div>
          )}
          <Table>
            <THead>
              <tr>
                <TH>Time</TH>
                <TH>Who</TH>
                <TH>Action</TH>
                <TH>Result</TH>
              </tr>
            </THead>
            <TBody>
              {logs.data.items.map((row) => (
                <LogRow key={row.id} row={row} />
              ))}
            </TBody>
          </Table>
        </>
      )}
    </Card>
  );
}

function LogRow({ row }: { row: CaseLogEntry }) {
  const failed = row.status >= 400;
  return (
    <tr>
      <TD className="whitespace-nowrap">{formatDateTime(row.created_at)}</TD>
      <TD>
        {row.party ? <Badge tone={PARTY_TONE[row.party]}>{humanize(row.party)}</Badge> : <span className="text-slate-500">Not logged in</span>}
        {row.user_name && <span className="ml-2">{row.user_name}</span>}
        {row.user_role && !row.user_name && <span className="ml-2 text-slate-500">{humanize(row.user_role)}</span>}
      </TD>
      <TD>
        {row.action}
        <p className="font-mono text-xs text-slate-500">
          {row.method} {row.path}
        </p>
      </TD>
      <TD>
        <Badge tone={failed ? 'red' : 'green'}>{row.status}</Badge>
        {row.error_message && <p className="mt-1 max-w-xs text-xs text-rose-700">{row.error_message}</p>}
      </TD>
    </tr>
  );
}
