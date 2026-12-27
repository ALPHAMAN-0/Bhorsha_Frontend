'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/feedback';
import { Field, Input, Textarea } from '@/components/ui/field';
import { ConfirmDialog } from '@/features/ops/confirm-dialog';
import { dhakaDay } from '@/features/ops/dates';
import { FilterBar, FilterNumber, FilterSelect, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { UserSuspensions } from '@/features/users/components/user-suspensions';
import { formatDateTime } from '@/lib/format';
import { MAX_ROWS } from '@/features/cases/api';
import { useRevokeStrike, useStrikes, useUpdateStrike } from '@/features/cases/hooks';
import { expiryFromDay, latestExpiry, parseStrikeFilters, strikeFiltersToSearch, strikeState } from '@/features/cases/strikes';
import { type Strike, STRIKE_STATUSES } from '@/features/cases/types';

export function OpsStrikes() {
  const [filters, change] = useUrlFilters(parseStrikeFilters, strikeFiltersToSearch);
  const strikes = useStrikes(filters);
  const [dialog, setDialog] = useState<{ kind: 'edit' | 'revoke'; strike: Strike } | null>(null);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="All strikes" description="A strike counts for up to 90 days. Three that count suspend the user for 7 days. New ones are issued from an upheld case." />
        <FilterBar>
          <FilterNumber label="User number" value={filters.userId} onChange={(userId) => change({ userId })} />
          <FilterSelect label="Status" any="Any status" value={filters.status} options={STRIKE_STATUSES} onChange={(status) => change({ status })} />
        </FilterBar>
        <ListState query={strikes} what="the strikes" isEmpty={(items) => items.length === 0} empty={<EmptyState title="No strikes match" />}>
          {(items) => (
            <>
              <ul className="divide-y divide-slate-100">
                {items.map((strike) => (
                  <StrikeRow key={strike.id} strike={strike} onEdit={() => setDialog({ kind: 'edit', strike })} onRevoke={() => setDialog({ kind: 'revoke', strike })} />
                ))}
              </ul>
              {items.length >= MAX_ROWS && (
                <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">These are the newest {MAX_ROWS}. Give a user number to see older ones.</p>
              )}
            </>
          )}
        </ListState>
      </Card>
      {filters.userId && <UserSuspensions userId={filters.userId} />}
      {dialog?.kind === 'edit' && <EditStrike strike={dialog.strike} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'revoke' && <RevokeStrike strike={dialog.strike} onClose={() => setDialog(null)} />}
    </div>
  );
}

function StrikeRow({ strike, onEdit, onRevoke }: { strike: Strike; onEdit: () => void; onRevoke: () => void }) {
  const state = strikeState(strike);
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
          Strike #{strike.id} <StatusBadge status={state} />
        </p>
        <p className="break-words text-slate-700">{strike.reason}</p>
        <p className="text-xs leading-5 text-slate-500">
          Against <UserRef id={strike.user_id} /> from{' '}
          <Link href={`/ops/cases/${strike.case_id}`} className="text-teal-800 underline underline-offset-2">
            case #{strike.case_id}
          </Link>
          . Issued by user #{strike.issued_by} on {formatDateTime(strike.issued_at)}. <Until strike={strike} state={state} />
        </p>
      </div>
      {strike.status === 'ACTIVE' && (
        <div className="flex gap-2">
          {state === 'ACTIVE' && (
            <Button variant="secondary" size="sm" onClick={onEdit}>
              Edit
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onRevoke}>
            Revoke
          </Button>
        </div>
      )}
    </li>
  );
}

function Until({ strike, state }: { strike: Strike; state: ReturnType<typeof strikeState> }) {
  if (state === 'ACTIVE') return <>Counts until {formatDateTime(strike.expires_at)}.</>;
  if (state === 'EXPIRED') return <>Stopped counting on {formatDateTime(strike.expires_at)}.</>;
  if (state === 'REVOKED') return <>Revoked on {formatDateTime(strike.revoked_at)}.</>;
  return <>Overturned by an appeal.</>;
}

function EditStrike({ strike, onClose }: { strike: Strike; onClose: () => void }) {
  const update = useUpdateStrike();
  const oldDay = dhakaDay(Date.parse(strike.expires_at));
  const [reason, setReason] = useState(strike.reason);
  const [day, setDay] = useState(oldDay);

  const changes = {
    ...(reason.trim() !== strike.reason ? { reason: reason.trim() } : {}),
    ...(day !== oldDay ? { expiresAt: expiryFromDay(day, strike.issued_at) } : {}),
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({ id: strike.id, ...changes }, { onSuccess: onClose });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Edit strike #${strike.id}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={update.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="edit-strike" loading={update.isPending} disabled={!reason.trim() || Object.keys(changes).length === 0}>
            Save
          </Button>
        </>
      }
    >
      <form id="edit-strike" onSubmit={submit} className="space-y-4">
        <ErrorAlert error={update.error} title="Not saved" />
        <Field label="Reason" hint="The user sees this.">
          <Textarea required maxLength={4000} value={reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
        <Field label="Counts until the end of" hint="At most 90 days after it was issued.">
          <Input
            type="date"
            required
            min={dhakaDay()}
            max={dhakaDay(latestExpiry(strike.issued_at))}
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
        </Field>
      </form>
    </Dialog>
  );
}

function RevokeStrike({ strike, onClose }: { strike: Strike; onClose: () => void }) {
  const revoke = useRevokeStrike();
  return (
    <ConfirmDialog
      title={`Revoke strike #${strike.id}?`}
      action="Revoke"
      danger
      pending={revoke.isPending}
      error={revoke.error}
      onClose={onClose}
      onConfirm={() => revoke.mutate(strike.id, { onSuccess: onClose })}
    >
      <p>It stops counting. If it was part of a suspension and fewer than three strikes are left, the suspension ends too. This cannot be undone.</p>
    </ConfirmDialog>
  );
}
