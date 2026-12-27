'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { useRole } from '@/features/identity/use-role';
import { FilterBar, FilterDay, FilterNumber, FilterSelect, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { formatDateTime, humanize } from '@/lib/format';
import { auditFiltersToSearch, fieldChanges, parseAuditFilters, recordHref, recordName } from '../audit';
import { useAuditLogs } from '../hooks';
import { AUDIT_ENTITIES, type AuditEntity, type AuditLog } from '../types';

export function AuditLogs() {
  const [filters, change] = useUrlFilters(parseAuditFilters, auditFiltersToSearch);
  const logs = useAuditLogs(filters);
  return (
    <Card>
      <CardHeader title="All changes" description="Newest first. Open one to see the saved values." />
      <FilterBar>
        <FilterSelect
          label="Record"
          any="Any record"
          value={filters.entity}
          options={Object.keys(AUDIT_ENTITIES) as AuditEntity[]}
          names={AUDIT_ENTITIES}
          onChange={(entity) => change({ entity })}
        />
        <FilterNumber label="Done by user" value={filters.userId} onChange={(userId) => change({ userId })} />
        <FilterDay label="From" value={filters.from} onChange={(from) => change({ from })} />
        <FilterDay label="To" value={filters.to} onChange={(to) => change({ to })} />
      </FilterBar>
      <ListState query={logs} what="the audit log" isEmpty={({ pages }) => pages[0].length === 0} empty={<EmptyState title="No changes match" />}>
        {({ pages }) => (
          <>
            <ul className="divide-y divide-slate-100">
              {pages.flat().map((log) => (
                <LogRow key={log.id} log={log} />
              ))}
            </ul>
            {logs.hasNextPage && (
              <div className="flex justify-center border-t border-slate-100 px-4 py-3">
                <Button variant="secondary" size="sm" loading={logs.isFetchingNextPage} onClick={() => void logs.fetchNextPage()}>
                  Load older changes
                </Button>
              </div>
            )}
          </>
        )}
      </ListState>
    </Card>
  );
}

function LogRow({ log }: { log: AuditLog }) {
  return (
    <li>
      <details className="group text-sm">
        <summary className="flex cursor-pointer list-none items-start gap-2 px-5 py-3 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          <ChevronRight className="mt-0.5 size-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90" aria-hidden />
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
            <span>
              <span className="font-medium text-slate-900">{humanize(log.action)}</span> <span className="text-slate-600">{recordName(log)}</span>
            </span>
            <span className="text-xs text-slate-500">
              {log.user_id ? `user #${log.user_id}` : 'the system'}, {formatDateTime(log.created_at)}
            </span>
          </span>
        </summary>
        <LogValues log={log} />
      </details>
    </li>
  );
}

function LogValues({ log }: { log: AuditLog }) {
  const href = recordHref(log, useRole());
  const changes = fieldChanges(log);
  return (
    <div className="space-y-3 pr-5 pb-4 pl-11">
      {changes.length === 0 ? (
        <p className="text-slate-500">The API saved no values for this change.</p>
      ) : (
        <dl className="grid gap-x-4 gap-y-1 rounded-lg bg-slate-50 px-3 py-2 text-xs sm:grid-cols-[max-content_1fr]">
          {changes.map(({ field, before, after }) => (
            <div key={field} className="contents">
              <dt className="font-mono text-slate-500">{field}</dt>
              <dd className="mb-1 min-w-0 break-words text-slate-900 sm:mb-0">
                {before !== undefined && <del className="text-slate-500">{before}</del>}
                {before !== undefined && after !== undefined && ' → '}
                {after}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-xs leading-5 break-words text-slate-500">
        {log.user_id && (
          <>
            Done by <UserRef id={log.user_id} />
            {log.ip_address && ` from ${log.ip_address}`}.{' '}
          </>
        )}
        {href && (
          <>
            <Link href={href} className="text-teal-800 underline underline-offset-2">
              Open {recordName(log).toLowerCase()}
            </Link>
            .{' '}
          </>
        )}
        {log.request_id && <span className="font-mono">Request id {log.request_id}</span>}
      </p>
    </div>
  );
}
