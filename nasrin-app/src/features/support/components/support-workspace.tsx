'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Select } from '@/components/ui/field';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useSession } from '@/features/identity/hooks';
import { useCases } from '@nasrin/features/cases/hooks';
import { CASE_STATUSES, type CaseStatus, type SupportCase } from '@nasrin/features/cases/types';
import { formatRelative, humanize } from '@/lib/format';

type StatusFilter = 'ALL' | CaseStatus;

/** The support officer's assigned work, kept separate from the shared case queue. */
export function SupportWorkspace() {
  const { data: me, isPending: sessionPending } = useSession();
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const query = useCases({ status: status === 'ALL' ? undefined : status, assignee: 'all', limit: 100 });
  const assigned = useMemo(() => (query.data ?? []).filter((item) => item.assigned_to === me?.id), [query.data, me?.id]);

  if (sessionPending || query.isPending) {
    return <div className="space-y-3" aria-busy><Skeleton className="h-14 w-full" /><Skeleton className="h-48 w-full" /></div>;
  }

  if (!me || (me.role !== 'SUPPORT' && me.role !== 'ADMIN')) {
    return <Alert tone="warning" title="Support access required">This workspace is available to support officers and admins.</Alert>;
  }

  return (
    <Card>
      <SupportCaseToolbar status={status} count={assigned.length} refreshing={query.isFetching} onStatus={setStatus} onRefresh={() => void query.refetch()} />
      {query.error ? (
        <div className="space-y-3 p-5"><ErrorAlert error={query.error} title="Could not load your cases" /><Button variant="secondary" onClick={() => void query.refetch()}>Try again</Button></div>
      ) : assigned.length === 0 ? (
        <EmptyState title="No assigned cases" description="Cases assigned to you will appear here. Open the full queue to take another case." />
      ) : <SupportCaseTable cases={assigned} />}
      <div className="border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
        <Link href="/ops/cases" className="font-medium text-teal-800 underline underline-offset-2">Open full case queue</Link>
      </div>
    </Card>
  );
}

function SupportCaseToolbar({ status, count, refreshing, onStatus, onRefresh }: { status: StatusFilter; count: number; refreshing: boolean; onStatus: (status: StatusFilter) => void; onRefresh: () => void }) {
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4">
      <Field label="Status" className="w-48">
        <Select value={status} onChange={(event) => onStatus(event.target.value as StatusFilter)}>
          <option value="ALL">All statuses</option>
          {CASE_STATUSES.map((value) => <option key={value} value={value}>{humanize(value)}</option>)}
        </Select>
      </Field>
      <span className="ml-auto text-sm text-slate-500">{count} assigned {count === 1 ? 'case' : 'cases'}</span>
      <Button variant="secondary" onClick={onRefresh} loading={refreshing}>Refresh</Button>
    </div>
  );
}

function SupportCaseTable({ cases }: { cases: SupportCase[] }) {
  return (
    <Table>
      <THead><tr><TH>Case</TH><TH>Category</TH><TH>Status</TH><TH>Reporter</TH><TH>Ride</TH><TH>Opened</TH></tr></THead>
      <TBody>{cases.map((item) => <SupportCaseRow key={item.id} item={item} />)}</TBody>
    </Table>
  );
}

function SupportCaseRow({ item }: { item: SupportCase }) {
  return (
    <tr className="hover:bg-slate-50">
      <TD><Link href={`/ops/cases/${item.id}`} className="font-medium text-teal-800 underline underline-offset-2">#{item.id}</Link><p className="mt-0.5 line-clamp-1 max-w-sm text-xs text-slate-500">{item.description}</p></TD>
      <TD>{humanize(item.type)}</TD>
      <TD><StatusBadge status={item.status} /></TD>
      <TD>#{item.reporter_id}</TD>
      <TD>{item.ride_id ? `#${item.ride_id}` : '—'}</TD>
      <TD>{formatRelative(item.created_at)}</TD>
    </tr>
  );
}
