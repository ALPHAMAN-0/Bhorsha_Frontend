'use client';

import { useQuery } from '@tanstack/react-query';
import { Banknote, Car, CircleCheck, type LucideIcon, ReceiptText } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useSession } from '@/features/identity/hooks';
import { useNow } from '@/features/ops/use-now';
import { listMyRides } from '@/features/trips/api';
import { tripKeys } from '@/features/trips/hooks';
import type { RideView } from '@/features/trips/types';
import { formatTk } from '@/lib/format';
import { aggregateRiderDashboard, axisTop, type MonthBucket } from '../logic';

/** The API gives at most 50 rides a page. More than 500 rides are not read: the page would wait too long. */
const PAGE = 50;
const MAX_PAGES = 10;

async function listAllMine(): Promise<{ rides: RideView[]; total: number }> {
  const first = await listMyRides({ page: 1, limit: PAGE });
  const pages = Math.min(MAX_PAGES, Math.ceil(first.meta.total / PAGE));
  const others = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, index) => listMyRides({ page: index + 2, limit: PAGE })));
  return { rides: [first, ...others].flatMap(({ items }) => items), total: first.meta.total };
}

/** The rider's own numbers. All of them are counted from GET /rides/my. */
export function RiderDashboard() {
  const { data: user } = useSession();
  const now = useNow(60_000);
  const query = useQuery({ queryKey: [...tripKeys.myRidesRoot, 'dashboard'], queryFn: listAllMine, staleTime: 30_000 });

  return (
    <>
      <PageHeader title="Your dashboard" description="Your rides and what you spent, counted from your ride history." actions={<ButtonLink href="/rider">Book a ride</ButtonLink>} />
      {query.isError ? (
        <div className="space-y-4">
          <ErrorAlert error={query.error} title="Your rides did not load" />
          <Button variant="secondary" loading={query.isFetching} onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : query.isPending || !user || now === 0 ? (
        <PageSkeleton />
      ) : query.data.rides.length === 0 ? (
        <Card>
          <EmptyState title="No rides yet" description="After your first ride you see your rides and your spending of every month here." action={<ButtonLink href="/rider">Book a ride</ButtonLink>} />
        </Card>
      ) : (
        <Numbers {...query.data} viewerId={user.id} now={now} />
      )}
    </>
  );
}

function Numbers({ rides, total, viewerId, now }: { rides: RideView[]; total: number; viewerId: number; now: number }) {
  const stats = aggregateRiderDashboard(rides, viewerId, now);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Car} label="Rides" value={String(stats.totalRides)} note={`${stats.sharedRides} shared`} />
        <Stat icon={CircleCheck} label="Finished rides" value={String(stats.completedRides)} note="The others were cancelled or are still on" />
        <Stat icon={Banknote} label="Spent" value={formatTk(stats.totalSpending)} note="Fares of finished rides" />
        <Stat icon={ReceiptText} label="Average fare" value={formatTk(stats.averageFare)} note="Of a finished ride" />
      </div>
      {total > rides.length && <p className="text-note text-muted">Counted from your newest {rides.length} rides.</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Rides a month" description="The last 6 months. All rides that you booked or joined, cancelled ones too." />
          <CardBody>
            <MonthChart months={stats.months} valueOf={(month) => month.rides} format={(value) => `${value} ${value === 1 ? 'ride' : 'rides'}`} tick={String} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Spent a month" description="The last 6 months. The locked fares of finished rides." />
          <CardBody>
            <MonthChart months={stats.months} valueOf={(month) => month.spending} format={formatTk} tick={formatTk} />
          </CardBody>
        </Card>
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-semibold text-brand">The same numbers as a table</summary>
        <Card className="mt-3">
          <Table>
            <THead>
              <tr>
                <TH>Month</TH>
                <TH className="text-right">Rides</TH>
                <TH className="text-right">Spent</TH>
              </tr>
            </THead>
            <TBody>
              {stats.months.map((month) => (
                <tr key={month.key}>
                  <TD>{month.label}</TD>
                  <TD className="text-right tabular-nums">{month.rides}</TD>
                  <TD className="text-right tabular-nums">{formatTk(month.spending)}</TD>
                </tr>
              ))}
            </TBody>
          </Table>
        </Card>
      </details>
    </div>
  );
}

function Stat({ icon: Icon, label, value, note }: { icon: LucideIcon; label: string; value: string; note: string }) {
  return (
    <Card>
      <CardBody className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-note font-semibold text-muted">{label}</p>
          <p className="mt-1 text-figure font-bold text-ink">{value}</p>
          <p className="mt-0.5 text-note text-muted">{note}</p>
        </div>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-pale text-brand">
          <Icon className="size-5" aria-hidden />
        </span>
      </CardBody>
    </Card>
  );
}

/** One bar a month. The highest one has its number above it; every bar tells its own when it is pointed at or focused. */
function MonthChart({
  months,
  valueOf,
  format,
  tick,
}: {
  months: MonthBucket[];
  valueOf: (month: MonthBucket) => number;
  format: (value: number) => string;
  tick: (value: number) => string;
}) {
  const largest = Math.max(...months.map(valueOf));
  const top = axisTop(largest);
  const highest = largest > 0 ? months.findLast((month) => valueOf(month) === largest) : undefined;
  return (
    <div className="flex gap-3 pt-6 text-xs text-muted">
      <div aria-hidden className="flex h-44 flex-col justify-between text-right tabular-nums *:-my-2 *:leading-4">
        {[top, top / 2, 0].map((value) => (
          <span key={value}>{tick(value)}</span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-44 border-b border-field">
          <span aria-hidden className="absolute inset-x-0 top-0 border-t border-line" />
          <span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-line" />
          <ul className="absolute inset-0 flex">
            {months.map((month) => {
              const value = valueOf(month);
              return (
                <li key={month.key} className="flex-1">
                  <button type="button" aria-label={`${month.label}: ${format(value)}`} className="group relative flex size-full cursor-default items-end justify-center focus:outline-hidden">
                    <span className="relative w-6 rounded-t bg-brand transition-colors group-hover:bg-brand-dark group-focus-visible:bg-brand-dark" style={{ height: `${(value / top) * 100}%` }}>
                      <span
                        aria-hidden
                        className={
                          'absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 rounded-md px-1.5 py-0.5 font-semibold whitespace-nowrap tabular-nums ' +
                          'group-hover:block group-hover:bg-ink group-hover:text-white group-focus-visible:block group-focus-visible:bg-ink group-focus-visible:text-white ' +
                          (month === highest ? 'text-ink' : 'hidden')
                        }
                      >
                        {format(value)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div aria-hidden className="mt-2 flex text-center">
          {months.map(({ key, short }) => (
            <span key={key} className="flex-1">
              {short}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
