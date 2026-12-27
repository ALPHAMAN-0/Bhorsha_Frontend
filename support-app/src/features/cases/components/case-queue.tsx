'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Select } from '@/components/ui/field';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useSession } from '@/features/identity/hooks';
import { formatRelative, humanize } from '@/lib/format';
import {
  applyCaseFilters,
  type AssigneeFilter,
  type CaseFilters,
  caseFiltersToSearch,
  mayHaveMore,
  nextLimit,
  parseCaseFilters,
} from '@/features/cases/filters';
import { useCases } from '@/features/cases/hooks';
import { CASE_STATUSES, CASE_TYPES, type CaseStatus, type CaseType } from '@/features/cases/types';

export function CaseQueue() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseCaseFilters(searchParams), [searchParams]);
  const { data: me } = useSession();
  const { data, error, isPending, isFetching, refetch } = useCases(filters);

  const change = (patch: Partial<CaseFilters>) => {
    // A new filter starts from the first page.
    router.replace(`${pathname}${caseFiltersToSearch({ ...filters, limit: 20, ...patch })}`, { scroll: false });
  };

  const rows = data ? applyCaseFilters(data, filters, me?.id) : [];
  const hidden = data ? data.length - rows.length : 0;

  return (
    <Card>
      <form className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4" onSubmit={(event) => event.preventDefault()}>
        <Field label="Status" className="w-44">
          <Select value={filters.status ?? ''} onChange={(event) => change({ status: (event.target.value || undefined) as CaseStatus | undefined })}>
            <option value="">Any status</option>
            {CASE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {humanize(status)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category" className="w-44" hint="Applies to the loaded cases">
          <Select value={filters.type ?? ''} onChange={(event) => change({ type: (event.target.value || undefined) as CaseType | undefined })}>
            <option value="">Any category</option>
            {CASE_TYPES.map((type) => (
              <option key={type} value={type}>
                {humanize(type)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Assignee" className="w-44" hint="Applies to the loaded cases">
          <Select value={filters.assignee} onChange={(event) => change({ assignee: event.target.value as AssigneeFilter })}>
            <option value="all">Anyone</option>
            <option value="mine">Assigned to me</option>
            <option value="unassigned">Unassigned</option>
          </Select>
        </Field>
        <Button variant="secondary" onClick={() => void refetch()} loading={isFetching && !isPending} className="ml-auto">
          Refresh
        </Button>
      </form>

      {error ? (
        <div className="space-y-3 p-5">
          <ErrorAlert error={error} title="Could not load the cases" />
          <Button variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : isPending ? (
        <div className="space-y-2 p-5" aria-busy>
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No cases match"
          description={hidden > 0 ? `${hidden} loaded ${hidden === 1 ? 'case is' : 'cases are'} hidden by the category or assignee filter.` : 'The queue is empty for this status.'}
        />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Case</TH>
              <TH>Category</TH>
              <TH>Status</TH>
              <TH>Reporter</TH>
              <TH>Subject</TH>
              <TH>Ride</TH>
              <TH>Assigned</TH>
              <TH>Opened</TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <TD>
                  <Link href={`/ops/cases/${item.id}`} className="font-medium text-teal-800 underline underline-offset-2">
                    #{item.id}
                  </Link>
                  <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-500">{item.description}</p>
                </TD>
                <TD>{humanize(item.type)}</TD>
                <TD>
                  <StatusBadge status={item.status} />
                </TD>
                <TD>#{item.reporter_id}</TD>
                <TD>{item.subject_id ? `#${item.subject_id}` : '—'}</TD>
                <TD>{item.ride_id ? `#${item.ride_id}` : '—'}</TD>
                <TD>{item.assigned_to === null ? <span className="text-slate-500">Unassigned</span> : item.assigned_to === me?.id ? 'Me' : `#${item.assigned_to}`}</TD>
                <TD>{formatRelative(item.created_at)}</TD>
              </tr>
            ))}
          </TBody>
        </Table>
      )}

      {data && !error && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
          <span>
            Showing the newest {data.length} {data.length === 1 ? 'case' : 'cases'}
            {hidden > 0 && ` (${hidden} hidden by filters)`}.
          </span>
          {mayHaveMore(data.length, filters) ? (
            <Button variant="secondary" size="sm" loading={isFetching} onClick={() => change({ limit: nextLimit(filters.limit) })}>
              Load 20 more
            </Button>
          ) : data.length >= 100 ? (
            <span>Only the newest 100 can be listed; filter by status to narrow down.</span>
          ) : null}
        </div>
      )}
    </Card>
  );
}
