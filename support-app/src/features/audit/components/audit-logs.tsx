'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Input, Select } from '@/components/ui/field';
import { useSession, useUsers } from '@/features/identity/hooks';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { formatDateTime, humanize } from '@/lib/format';
import { auditFiltersToSearch, fieldChanges, parseAuditFilters, recordName } from '../audit';
import { useAuditLogs } from '../hooks';
import { type AuditEntity, type AuditLog } from '../types';

type AuditTab = 'ALL' | 'CASES' | 'STRIKES' | 'FARES' | 'ACCOUNTS';
type PreviewLog = AuditLog & { summary: string };

const TABS: Array<{ value: AuditTab; label: string; entity?: AuditEntity }> = [
  { value: 'ALL', label: 'All' },
  { value: 'CASES', label: 'Cases', entity: 'support_cases' },
  { value: 'STRIKES', label: 'Strikes', entity: 'strikes' },
  { value: 'FARES', label: 'Fares', entity: 'fare_rules' },
  { value: 'ACCOUNTS', label: 'Accounts', entity: 'users' },
];

export type AuditPreviewData = { logs: PreviewLog[]; people: Record<number, string>; selectedId?: number };

export function AuditLogs({ previewData }: { previewData?: AuditPreviewData }) {
  const [filters, change] = useUrlFilters(parseAuditFilters, auditFiltersToSearch);
  const month = useMemo(() => getDhakaMonth(), []);
  const previousMonth = useMemo(() => getDhakaMonth(-1), []);
  const [period, setPeriod] = useState<'THIS_MONTH' | 'LAST_MONTH' | 'ALL_TIME' | 'CUSTOM'>(() => {
    if (!filters.from && !filters.to) return 'THIS_MONTH';
    if (filters.from === month.from && filters.to === month.to) return 'THIS_MONTH';
    if (filters.from === previousMonth.from && filters.to === previousMonth.to) return 'LAST_MONTH';
    return 'CUSTOM';
  });
  const effectiveFilters = useMemo(() => ({
    ...filters,
    from: period === 'ALL_TIME' ? undefined : filters.from ?? (period === 'LAST_MONTH' ? previousMonth.from : month.from),
    to: period === 'ALL_TIME' ? undefined : filters.to ?? (period === 'LAST_MONTH' ? previousMonth.to : month.to),
  }), [filters, month, period, previousMonth]);
  const logs = useAuditLogs(effectiveFilters, !previewData);
  const { data: me } = useSession(!previewData);
  // This endpoint is Admin-only and its maximum page size is 50.
  const users = useUsers({ page: 1, limit: 50 }, !previewData && me?.role === 'ADMIN');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(previewData?.selectedId ?? null);

  const people = useMemo(() => previewData
    ? new Map(Object.entries(previewData.people).map(([id, name]) => [Number(id), name]))
    : new Map((users.data?.items ?? []).map((user) => [user.id, user.fullName])), [previewData, users.data]);
  const allItems = useMemo(() => previewData?.logs ?? logs.data?.pages.flat() ?? [], [logs.data, previewData]);
  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const from = effectiveFilters.from ? Date.parse(`${effectiveFilters.from}T00:00:00+06:00`) : Number.NEGATIVE_INFINITY;
    const to = effectiveFilters.to ? Date.parse(`${effectiveFilters.to}T23:59:59.999+06:00`) : Number.POSITIVE_INFINITY;
    return allItems.filter((item) => {
      if (filters.entity && item.entity !== filters.entity) return false;
      const at = Date.parse(item.created_at);
      if (at < from || at > to) return false;
      if (!query) return true;
      const person = item.user_id === null ? 'system' : people.get(item.user_id) ?? `user ${item.user_id}`;
      return `${person} ${summaryFor(item)} ${recordName(item)}`.toLocaleLowerCase().includes(query);
    });
  }, [allItems, effectiveFilters.from, effectiveFilters.to, filters.entity, people, search]);
  const selected = visibleItems.find((item) => item.id === selectedId) ?? visibleItems[0];
  const activeTab = TABS.find((tab) => tab.entity === filters.entity)?.value ?? 'ALL';
  const periodValue = period;

  const chooseTab = (tab: AuditTab) => change({ entity: TABS.find((item) => item.value === tab)?.entity });
  const choosePeriod = (value: string) => {
    if (value === 'ALL_TIME') { setPeriod('ALL_TIME'); change({ from: undefined, to: undefined }); }
    else if (value === 'THIS_MONTH') { setPeriod('THIS_MONTH'); change(month); }
    else if (value === 'LAST_MONTH') { setPeriod('LAST_MONTH'); change(previousMonth); }
  };

  if (!previewData && logs.isPending) return <AuditLoading />;
  if (!previewData && logs.error) return <Card><CardBody><p className="text-sm text-rose-700">Could not load the audit log. Please check your connection and try again.</p></CardBody></Card>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="relative block w-full sm:w-[250px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by person" aria-label="Search by person" className="h-9 rounded-xl pl-9 text-xs" />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Filter audit events" className="flex flex-wrap gap-1.5">
            {TABS.map((tab) => <button key={tab.value} type="button" role="tab" aria-selected={activeTab === tab.value} onClick={() => chooseTab(tab.value)} className={`h-8 rounded-full border px-3 text-xs font-medium ${activeTab === tab.value ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{tab.label}</button>)}
          </div>
          <Select aria-label="Audit date range" value={periodValue} onChange={(event) => choosePeriod(event.target.value)} className="!h-9 !w-32 shrink-0 rounded-full px-4 text-xs">
            <option value="THIS_MONTH">This month</option>
            <option value="LAST_MONTH">Last month</option>
            <option value="ALL_TIME">All time</option>
            {periodValue === 'CUSTOM' && <option value="CUSTOM">Selected dates</option>}
          </Select>
        </div>
      </div>

      {visibleItems.length === 0 ? <Card><CardBody><EmptyState
        title={search.trim() ? 'No audit events match your search' : period === 'ALL_TIME' ? 'No audit events match' : 'No audit events in this period'}
        description={search.trim() ? 'Clear the search or try a different name.' : period === 'ALL_TIME' ? 'Try another person or filter.' : 'Older audit events may be outside the selected date range.'}
        action={search.trim()
          ? <button type="button" onClick={() => setSearch('')} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">Clear search</button>
          : period !== 'ALL_TIME'
            ? <button type="button" onClick={() => choosePeriod('ALL_TIME')} className="rounded-full border border-teal-700 bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800">Show all time</button>
            : undefined}
      /></CardBody></Card> : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(310px,0.9fr)]">
          <Card className="overflow-hidden rounded-2xl">
            <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[11px]">
              <thead className="bg-slate-100 text-slate-600"><tr><th className="px-4 py-3 font-medium">When</th><th className="px-3 py-3 font-medium">Who</th><th className="px-3 py-3 font-medium">What happened</th><th className="px-4 py-3 text-right font-medium"><span className="sr-only">Action</span></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {visibleItems.map((item) => <tr key={item.id} className={selected?.id === item.id ? 'bg-[#edf8f5]' : 'hover:bg-slate-50'}>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{shortWhen(item.created_at)}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-700">{item.user_id === null ? 'System' : people.get(item.user_id) ?? `User ${item.user_id}`}</td>
                  <td className="px-3 py-3 text-slate-700">{summaryFor(item)}</td>
                  <td className="px-4 py-3 text-right"><button type="button" onClick={() => setSelectedId(item.id)} aria-pressed={selected?.id === item.id} className="font-medium text-teal-700 hover:underline">View</button></td>
                </tr>)}
              </tbody>
            </table></div>
            {!previewData && logs.hasNextPage && <div className="border-t border-slate-100 px-4 py-3 text-center"><button type="button" disabled={logs.isFetchingNextPage} onClick={() => void logs.fetchNextPage()} className="text-xs font-medium text-teal-800 disabled:opacity-60">{logs.isFetchingNextPage ? 'Loading…' : 'Load older changes'}</button></div>}
          </Card>
          {selected && <AuditDetail log={selected} actor={selected.user_id === null ? 'System' : people.get(selected.user_id) ?? `User ${selected.user_id}`} />}
        </div>
      )}
    </div>
  );
}

function AuditDetail({ log, actor }: { log: AuditLog; actor: string }) {
  const changes = fieldChanges(log);
  return <Card className="rounded-2xl"><CardBody className="space-y-3 p-4 sm:p-5">
    <div><h2 className="text-sm font-medium text-slate-900">{detailTitle(log)}</h2><p className="mt-0.5 text-[11px] text-slate-500">{formatDateTime(log.created_at)}</p></div>
    <dl className="space-y-2 border-t border-slate-100 pt-3 text-xs">
      <DetailFact label="Who" value={actor} />
      <DetailFact label="Item" value={recordName(log)} />
      {log.ip_address && <DetailFact label="IP address" value={log.ip_address} />}
      {log.request_id && <DetailFact label="Request ID" value={log.request_id} />}
    </dl>
    {changes.length > 0 && <div className="space-y-2 border-t border-slate-100 pt-3">
      {changes.some((change) => change.before !== undefined) && <ChangeBlock title="Before" tone="red" lines={changes.filter((change) => change.before !== undefined).map((change) => `${humanize(change.field)}: ${change.before}`)} />}
      {changes.some((change) => change.after !== undefined) && <ChangeBlock title="After" tone="green" lines={changes.filter((change) => change.after !== undefined).map((change) => `${humanize(change.field)}: ${change.after}`)} />}
    </div>}
  </CardBody></Card>;
}

function ChangeBlock({ title, tone, lines }: { title: string; tone: 'red' | 'green'; lines: string[] }) {
  return <section className={`rounded-xl px-3 py-2.5 text-xs ${tone === 'red' ? 'bg-rose-50 text-rose-900' : 'bg-emerald-50 text-emerald-900'}`}><h3 className="mb-1 font-medium">{title}</h3>{lines.map((line) => <p key={line} className="leading-5 text-slate-700">{line}</p>)}</section>;
}

function DetailFact({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-4"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium text-slate-900">{value}</dd></div>;
}

function AuditLoading() {
  return <div className="space-y-3" aria-busy><Skeleton className="h-9 w-full" /><div className="grid gap-4 lg:grid-cols-[1.5fr_0.9fr]"><Skeleton className="h-96 w-full" /><Skeleton className="h-80 w-full" /></div></div>;
}

function summaryFor(log: AuditLog & { summary?: string }) {
  return log.summary ?? `${humanize(log.action)} ${recordName(log)}`;
}

function detailTitle(log: AuditLog & { summary?: string }) {
  if (log.action === 'fare_rule.updated') return 'Changed the car fare';
  return humanize(log.action);
}

function shortWhen(iso: string) {
  const date = new Date(iso);
  const dayKey = (value: Date) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Dhaka' }).format(value);
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' }).format(date);
  if (dayKey(date) === dayKey(new Date())) return `Today ${time}`;
  if (dayKey(date) === dayKey(new Date(Date.now() - 86_400_000))) return `Yesterday ${time}`;
  const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' }).format(date);
  return `${dayMonth} ${time}`;
}

function getDhakaMonth(offset = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Dhaka' }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const monthIndex = Number(parts.find((part) => part.type === 'month')?.value) - 1 + offset;
  const start = new Date(Date.UTC(year, monthIndex, 1));
  const end = new Date(Date.UTC(year, monthIndex + 1, 0));
  const dateText = (date: Date) => date.toISOString().slice(0, 10);
  return { from: dateText(start), to: dateText(end) };
}
