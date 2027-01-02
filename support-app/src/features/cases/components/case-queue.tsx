'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Input } from '@/components/ui/field';
import { useSession, useUsers } from '@/features/identity/hooks';
import { humanize } from '@/lib/format';
import { useCases } from '@/features/cases/hooks';
import { CASE_STATUSES, type CaseStatus, type CaseType, type SupportCase } from '@/features/cases/types';
import { useUpdateCase } from '../hooks';

const TABS: Array<{ status: CaseStatus; label: string }> = [
  { status: 'OPEN', label: 'Open' },
  { status: 'UNDER_REVIEW', label: 'Under review' },
  { status: 'UPHELD', label: 'Upheld' },
  { status: 'DISMISSED', label: 'Dismissed' },
];
const EMPTY_CASES: SupportCase[] = [];

export function CaseQueue({ previewData }: { previewData?: { cases: SupportCase[]; people: Record<number, string> } }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedStatus = searchParams.get('status');
  const status: CaseStatus = CASE_STATUSES.includes(requestedStatus as CaseStatus) ? requestedStatus as CaseStatus : 'OPEN';
  const [search, setSearch] = useState('');
  const { data: me } = useSession(!previewData);
  const cases = useCases({ assignee: 'all', limit: 100 }, !previewData);
  // The user list is Admin-only and accepts at most 50 rows. A Support Officer
  // gets case records with user ids and should not make a request that returns 403.
  const users = useUsers({ page: 1, limit: 50 }, !previewData && me?.role === 'ADMIN');

  const names = useMemo(() => previewData ? new Map(Object.entries(previewData.people).map(([id, name]) => [Number(id), name])) : new Map((users.data?.items ?? []).map((user) => [user.id, user.fullName])), [previewData, users.data]);
  const items = previewData?.cases ?? cases.data ?? EMPTY_CASES;
  const counts = useMemo(() => {
    const result = new Map<CaseStatus, number>();
    for (const item of items) result.set(item.status, (result.get(item.status) ?? 0) + 1);
    return result;
  }, [items]);
  const rows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      if (item.status !== status) return false;
      if (!query) return true;
      const reporter = names.get(item.reporter_id) ?? `#${item.reporter_id}`;
      const subject = item.subject_id === null ? '' : names.get(item.subject_id) ?? `#${item.subject_id}`;
      return [item.id, item.ride_id ?? '', reporter, subject, item.description, humanize(item.type)]
        .some((value) => String(value).toLocaleLowerCase().includes(query));
    });
  }, [items, names, search, status]);

  const chooseStatus = (next: CaseStatus) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('status', next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-[300px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by case, ride or name" aria-label="Search by case, ride or name" className="h-9 rounded-xl pl-9 text-xs" />
        </label>
        <div role="tablist" aria-label="Filter cases by status" className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const selected = status === tab.status;
            const count = counts.get(tab.status) ?? 0;
            return (
              <button key={tab.status} type="button" role="tab" aria-selected={selected} onClick={() => chooseStatus(tab.status)} className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors ${selected ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
                {tab.label}{tab.status === 'OPEN' || tab.status === 'UNDER_REVIEW' ? ` ${count}` : ''}
              </button>
            );
          })}
        </div>
      </div>

      <Card className="overflow-hidden rounded-2xl">
        {!previewData && cases.error ? <div className="p-5"><ErrorAlert error={cases.error} title="Could not load the cases" /></div> : !previewData && cases.isPending ? (
          <div className="space-y-2 p-4" aria-busy><Skeleton className="h-9 w-full" /><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div>
        ) : rows.length === 0 ? (
          <EmptyState title={search ? 'No matching cases' : 'No cases in this status'} description={search ? 'Try a case number, ride number or person name.' : 'Cases in this status will appear here.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] table-fixed text-left text-[11px]">
              <thead className="bg-slate-100/90 text-slate-600"><tr>
                <th className="w-[8%] px-4 py-3 font-medium">Case</th>
                <th className="w-[13%] px-3 py-3 font-medium">Type</th>
                <th className="w-[15%] px-3 py-3 font-medium">Reported by</th>
                <th className="w-[15%] px-3 py-3 font-medium">About</th>
                <th className="w-[22%] px-3 py-3 font-medium">What they said</th>
                <th className="w-[15%] px-3 py-3 font-medium">Officer</th>
                <th className="w-[12%] px-4 py-3 text-right font-medium"><span className="sr-only">Action</span></th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((item) => <CaseQueueRow key={item.id} item={item} meId={me?.id} names={names} preview={!!previewData} />)}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function CaseQueueRow({ item, meId, names, preview = false }: { item: SupportCase; meId: number | undefined; names: Map<number, string>; preview?: boolean }) {
  const update = useUpdateCase(item.id);
  const assignToMe = () => {
    if (meId === undefined) return;
    update.mutate({ assignedTo: meId, ...(item.status === 'OPEN' ? { status: 'UNDER_REVIEW' as const } : {}) });
  };
  const typeTone: Record<CaseType, string> = {
    SAFETY: 'bg-rose-50 text-rose-700',
    OVERCHARGE: 'bg-amber-50 text-amber-800',
    CONDUCT: 'bg-slate-100 text-slate-700',
    OTHER: 'bg-blue-50 text-blue-700',
  };
  const assigned = item.assigned_to === null ? null : names.get(item.assigned_to) ?? (item.assigned_to === meId ? 'You' : `#${item.assigned_to}`);

  return (
    <tr className="h-[56px] hover:bg-slate-50/70">
      <td className="px-4 py-2.5"><Link href={`${preview ? '/preview' : '/ops'}/cases/${item.id}`} className="font-medium text-slate-700 hover:text-teal-800">Case {item.id}</Link></td>
      <td className="px-3 py-2.5"><span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium ${typeTone[item.type]}`}><span className="size-1 rounded-full bg-current" />{humanize(item.type)}</span></td>
      <td className="truncate px-3 py-2.5 text-slate-700" title={names.get(item.reporter_id) ?? `User ${item.reporter_id}`}>{names.get(item.reporter_id) ?? `#${item.reporter_id}`}</td>
      <td className="truncate px-3 py-2.5 text-slate-700" title={item.subject_id === null ? 'Not specified' : names.get(item.subject_id) ?? `User ${item.subject_id}`}>{item.subject_id === null ? '—' : names.get(item.subject_id) ?? `#${item.subject_id}`}</td>
      <td className="truncate px-3 py-2.5 text-slate-700" title={item.description}>{item.description}</td>
      <td className="truncate px-3 py-2.5 text-slate-600" title={assigned ?? 'Nobody yet'}>{assigned ?? 'Nobody yet'}</td>
      <td className="px-4 py-2.5 text-right">
        {item.assigned_to === null ? <button type="button" onClick={assignToMe} disabled={preview || meId === undefined || update.isPending} className="font-medium text-teal-700 hover:text-teal-900 disabled:opacity-50">{update.isPending ? 'Taking…' : 'Take'}</button> : <Link href={`${preview ? '/preview' : '/ops'}/cases/${item.id}`} className="font-medium text-teal-700 hover:text-teal-900">View</Link>}
        {update.error && <span className="sr-only">Could not assign case. {update.error.message}</span>}
      </td>
    </tr>
  );
}
