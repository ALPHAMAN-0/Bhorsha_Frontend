'use client';

import Link from 'next/link';
import { Lock } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/feedback';
import { Field, Input, Textarea } from '@/components/ui/field';
import { ConfirmDialog } from '@/features/ops/confirm-dialog';
import { dhakaDay } from '@/features/ops/dates';
import { FilterBar, FilterNumber, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { UserSuspensions } from '@/features/users/components/user-suspensions';
import { MAX_ROWS } from '@/features/cases/api';
import { useRevokeStrike, useStrikes, useUpdateStrike } from '@/features/cases/hooks';
import { expiryFromDay, latestExpiry, parseStrikeFilters, strikeFiltersToSearch, strikeState } from '@/features/cases/strikes';
import { type AppealWithStrike, type Strike } from '@/features/cases/types';
import { useAppeals } from '@/features/cases/hooks';
import { useSession, useUsers } from '@/features/identity/hooks';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

type StrikeTab = 'ALL' | 'ACTIVE' | 'APPEALED' | 'REMOVED';

export type OpsStrikesPreviewData = {
  strikes: Strike[];
  appeals: AppealWithStrike[];
  people: Record<number, string>;
  operatorId: number;
  roleByUserId: Record<number, string>;
  hoursLeftByAppealId: Record<number, number>;
};

export function OpsStrikes({ previewData }: { previewData?: OpsStrikesPreviewData }) {
  const [filters, change] = useUrlFilters(parseStrikeFilters, strikeFiltersToSearch);
  const strikes = useStrikes(filters, !previewData);
  const appeals = useAppeals(undefined, !previewData);
  const { data: me } = useSession(!previewData);
  // GET /users is Admin-only and capped at 50. Support Officers use user ids.
  const users = useUsers({ page: 1, limit: 50 }, !previewData && me?.role === 'ADMIN');
  const [clockNow, setClockNow] = useState(0);
  useEffect(() => {
    const update = () => setClockNow(Date.now());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const [tab, setTab] = useState<StrikeTab>('ALL');
  const [dialog, setDialog] = useState<{ kind: 'edit' | 'revoke'; strike: Strike } | null>(null);
  const names = previewData
    ? new Map(Object.entries(previewData.people).map(([id, name]) => [Number(id), name]))
    : new Map((users.data?.items ?? []).map((user) => [user.id, user.fullName]));
  const appealItems = previewData?.appeals ?? appeals.data ?? [];
  const pending = appealItems.filter((appeal) => appeal.status === 'PENDING').slice(0, 2);
  const pendingStrikeIds = new Set(appealItems.filter((appeal) => appeal.status === 'PENDING').map((appeal) => appeal.strike_id));
  const myId = previewData?.operatorId ?? me?.id;
  const listQuery = previewData
    ? { data: previewData.strikes, error: null, isPending: false, refetch: () => undefined }
    : strikes;

  return (
    <div className="space-y-6">
      <section aria-labelledby="appeals-waiting-heading">
        <h2 id="appeals-waiting-heading" className="mb-2 text-sm font-medium text-slate-900">Appeals waiting</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {pending.map((appeal) => {
            const ownStrike = appeal.strike.issued_by === myId;
            const hoursLeft = previewData?.hoursLeftByAppealId[appeal.id] ?? (clockNow ? Math.max(0, Math.ceil((Date.parse(appeal.created_at) + 72 * 60 * 60 * 1000 - clockNow) / 3600000)) : 72);
            const issuer = appeal.strike.issued_by === myId ? 'you' : names.get(appeal.strike.issued_by) ?? `#${appeal.strike.issued_by}`;
            return <Card key={appeal.id} className="rounded-[15px] shadow-[0_2px_8px_rgba(15,23,42,0.05)]"><CardBody className="px-4 py-3.5">
              <div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d5f0ec] text-xs text-[#075b53]">{(names.get(appeal.strike.user_id) ?? `U${appeal.strike.user_id}`).split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{names.get(appeal.strike.user_id) ?? (previewData ? `User #${appeal.strike.user_id}` : <UserRef id={appeal.strike.user_id} />)}</p><p className="text-[11px] text-slate-500">{previewData ? `${previewData.roleByUserId[appeal.strike.user_id] ?? 'Member'} · Given by ${issuer}` : `Appeal for strike #${appeal.strike_id}`}</p></div></div><Badge tone={hoursLeft <= 24 ? 'amber' : 'green'}>{hoursLeft}h left</Badge></div>
              <p className="mt-3 line-clamp-2 text-[13px] text-slate-700">{appeal.statement}</p>
              {ownStrike ? <p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Lock className="size-4" />You gave this strike, so another officer must decide.</p> : <Link href={previewData ? '/preview/appeals' : '/ops/appeals'} className="mt-3 inline-flex h-9 items-center rounded-full bg-[#087b70] px-6 text-xs font-semibold text-white hover:bg-[#06675f]">Read and decide</Link>}
            </CardBody></Card>;
          })}
          {(previewData || appeals.isSuccess) && pending.length === 0 && <p className="text-sm text-slate-500">No appeals are waiting.</p>}
        </div>
      </section>
      <Card className="overflow-hidden rounded-[15px] shadow-[0_2px_8px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-2 pt-3.5"><h2 className="text-sm font-medium text-slate-900">All strikes</h2><div className="flex gap-1.5">{(['ALL', 'ACTIVE', 'APPEALED', 'REMOVED'] as const).map((value) => <button key={value} onClick={() => setTab(value)} className={`rounded-full border px-3 py-1.5 text-xs ${tab === value ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-600'}`}>{value === 'ALL' ? 'All' : value === 'ACTIVE' ? 'Active' : value === 'APPEALED' ? 'Appealed' : 'Removed'}</button>)}</div></div>
        {!previewData && <FilterBar>
          <FilterNumber label="User number" value={filters.userId} onChange={(userId) => change({ userId })} />
        </FilterBar>}
        <ListState query={listQuery} what="the strikes" isEmpty={(items) => items.length === 0} empty={<EmptyState title="No strikes match" />}>
          {(items) => (
            <>
              <Table><THead><tr><TH>Strike</TH><TH>Person</TH><TH>Reason</TH><TH>Case</TH><TH>Given by</TH><TH>Ends</TH><TH>Status</TH>{!previewData && <TH>Actions</TH>}</tr></THead><TBody>
                {items.filter((strike) => tab === 'ALL' || (tab === 'ACTIVE' && strikeState(strike) === 'ACTIVE' && !pendingStrikeIds.has(strike.id)) || (tab === 'APPEALED' && pendingStrikeIds.has(strike.id)) || (tab === 'REMOVED' && ['REVOKED', 'OVERTURNED', 'EXPIRED'].includes(strikeState(strike)))).map((strike) => <StrikeTableRow key={strike.id} strike={strike} appealed={pendingStrikeIds.has(strike.id)} name={names.get(strike.user_id)} issuerName={names.get(strike.issued_by)} onEdit={() => setDialog({ kind: 'edit', strike })} onRevoke={() => setDialog({ kind: 'revoke', strike })} preview={!!previewData} />)}
              </TBody></Table>
              {items.length >= MAX_ROWS && (
                <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">These are the newest {MAX_ROWS}. Give a user number to see older ones.</p>
              )}
            </>
          )}
        </ListState>
      </Card>
      {!previewData && filters.userId && <UserSuspensions userId={filters.userId} />}
      {dialog?.kind === 'edit' && <EditStrike strike={dialog.strike} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'revoke' && <RevokeStrike strike={dialog.strike} onClose={() => setDialog(null)} />}
    </div>
  );
}

function StrikeTableRow({ strike, appealed, name, issuerName, onEdit, onRevoke, preview = false }: { strike: Strike; appealed: boolean; name?: string; issuerName?: string; onEdit: () => void; onRevoke: () => void; preview?: boolean }) {
  const state = strikeState(strike);
  const label = appealed ? 'Appealed' : state === 'REVOKED' ? 'Removed' : state === 'OVERTURNED' ? 'Removed' : state === 'EXPIRED' ? 'Expired' : 'Active';
  const tone = appealed ? 'amber' : label === 'Active' ? 'red' : 'gray';
  return <tr><TD className="whitespace-nowrap">Strike {strike.id}</TD><TD><span className="block font-medium text-slate-900">{name ?? (preview ? `User #${strike.user_id}` : <UserRef id={strike.user_id} />)}</span><span className="text-[11px] text-slate-500">Person</span></TD><TD className="max-w-52 text-xs">{strike.reason}</TD><TD><Link className="text-teal-800 hover:underline" href={`${preview ? '/preview' : '/ops'}/cases/${strike.case_id}`}>Case {strike.case_id}</Link></TD><TD>{issuerName ?? (preview ? `User #${strike.issued_by}` : <UserRef id={strike.issued_by} />)}</TD><TD className="whitespace-nowrap text-xs">{label !== 'Removed' && strike.expires_at ? new Date(strike.expires_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' }) : '—'}</TD><TD><Badge tone={tone}>{label}</Badge></TD>{!preview && <TD><div className="flex gap-1">{state === 'ACTIVE' && <><Button size="sm" variant="ghost" onClick={onEdit}>Edit</Button><Button size="sm" variant="ghost" onClick={onRevoke}>Revoke</Button></>}</div></TD>}</tr>;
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
