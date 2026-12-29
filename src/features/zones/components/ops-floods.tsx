'use client';

import { useMemo, useState } from 'react';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useRole } from '@/features/identity/use-role';
import { FilterChips, ListState, Toolbar } from '@/features/ops/list';
import { ReasonDialog } from '@/features/ops/reason-dialog';
import { useNow } from '@/features/ops/use-now';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { useReadPage } from '@/lib/api/use-read';
import { formatDateTime, formatLeft, formatPoint } from '@/lib/format';
import { useRemoveFloodReport } from '../hooks';
import { floodsRead } from '../reads';
import { REMOVAL_REASON_MAX, type StaffFloodReport } from '../types';
import { floodFiltersToSearch, floodShape, floodState, type FloodState, parseFloodFilters } from '../zones';
import { useListMap } from './use-list-map';

const LISTS = [
  { value: 'live', label: 'Live now' },
  { value: 'over', label: 'Ended or removed' },
  { value: 'all', label: 'All' },
] as const;

const STATE: Record<FloodState, { label: string; tone: Tone }> = {
  CONFIRMED: { label: 'Confirmed', tone: 'red' },
  NEW: { label: 'New', tone: 'blue' },
  LOOKS_FALSE: { label: 'Looks false', tone: 'amber' },
  ENDED: { label: 'Ended', tone: 'gray' },
  REMOVED: { label: 'Removed', tone: 'gray' },
};

/** O17: deep water that riders and drivers reported. Everybody in the console sees it; an Admin may remove a report. */
export function OpsFloods() {
  const [filters, change] = useUrlFilters(parseFloodFilters, floodFiltersToSearch);
  const reports = useReadPage(floodsRead(filters));
  const shapes = useMemo(() => reports.data?.items.map(floodShape) ?? [], [reports.data]);
  const [map, show] = useListMap(shapes);
  return (
    <>
      {map}
      <Toolbar>
        <FilterChips label="Which reports" value={filters.list} options={LISTS} onChange={(list) => change({ list })} />
      </Toolbar>
      <Card>
        <ListState
          query={reports}
          what="the flood reports"
          isEmpty={({ items }) => items.length === 0}
          empty={<EmptyState title={filters.list === 'live' ? 'Nobody reports deep water now' : 'No flood reports match'} />}
        >
          {({ items, meta }) => (
            <>
              <FloodTable reports={items} onShow={show} />
              <Pagination {...meta} what="reports" onPage={(page) => change({ page })} />
            </>
          )}
        </ListState>
      </Card>
      <p className="mt-4 max-w-3xl text-note text-muted">
        A road is confirmed when 3 people nearby agree within 60 minutes. The one who reported it is the first of them, and each person who disagrees takes
        one away. A report by a driver with 100 trips and no strikes is confirmed at once. Bikes are not offered on roads with confirmed water.
      </p>
    </>
  );
}

function FloodTable({ reports, onShow }: { reports: StaffFloodReport[]; onShow: (id: number) => void }) {
  const admin = useRole() === 'ADMIN';
  const now = useNow(30_000);
  const [removing, setRemoving] = useState<StaffFloodReport | null>(null);
  return (
    <>
      <Table>
        <THead>
          <tr>
            <TH>What they wrote</TH>
            <TH>Reported by</TH>
            <TH>Agree</TH>
            <TH>Disagree</TH>
            <TH>Ends in</TH>
            <TH>Status</TH>
            <TH>
              <span className="sr-only">Actions</span>
            </TH>
          </tr>
        </THead>
        <TBody>
          {reports.map((report) => {
            const state = floodState(report);
            return (
              <tr key={report.id}>
                <TD className="max-w-80 min-w-56 whitespace-normal">
                  <span className="block text-sm font-semibold break-words">{report.note ?? 'No words, only the place'}</span>
                  <span className="block text-muted">{formatPoint(report)}</span>
                  {report.removal_reason && <span className="mt-1 block break-words text-muted">Removed: {report.removal_reason}</span>}
                </TD>
                <TD>
                  <UserRef id={report.reporter_id} />
                  {report.trusted_reporter && <span className="block text-muted">trusted driver</span>}
                </TD>
                <TD>{report.confirms + 1}</TD>
                <TD>{report.denials}</TD>
                <TD>{report.active ? now ? formatLeft(report.expires_at, now) : '' : `Ended ${formatDateTime(report.removed_at ?? report.expires_at)}`}</TD>
                <TD>
                  <Badge tone={STATE[state].tone}>{STATE[state].label}</Badge>
                </TD>
                <TD className="text-right">
                  <Button variant="ghost" size="sm" aria-label={`Show report ${report.id} on the map`} onClick={() => onShow(report.id)}>
                    Show on map
                  </Button>
                  {admin && report.active && (
                    <Button variant="ghost" size="sm" aria-label={`Remove report ${report.id}`} onClick={() => setRemoving(report)}>
                      Remove
                    </Button>
                  )}
                </TD>
              </tr>
            );
          })}
        </TBody>
      </Table>
      {removing && <RemoveReport report={removing} onClose={() => setRemoving(null)} />}
    </>
  );
}

function RemoveReport({ report, onClose }: { report: StaffFloodReport; onClose: () => void }) {
  const remove = useRemoveFloodReport();
  return (
    <ReasonDialog
      title={`Remove report #${report.id}?`}
      description="For a false report. It leaves the riders' map at once and stays in this list with your reason."
      action="Remove"
      maxLength={REMOVAL_REASON_MAX}
      pending={remove.isPending}
      error={remove.error}
      onClose={onClose}
      onSubmit={(reason) => remove.mutate({ id: report.id, reason }, { onSuccess: onClose })}
    />
  );
}
