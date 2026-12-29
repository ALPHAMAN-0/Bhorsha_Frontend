'use client';

import { useQuery } from '@tanstack/react-query';
import { Banknote, Car, CheckCircle2, ReceiptText, Users } from 'lucide-react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { PageHeader } from '@/components/layout/page-header';
import { useSession } from '@/features/identity/hooks';
import { listMyRides } from '@/features/trips/api';
import { cn } from '@/lib/cn';
import { formatTk } from '@/lib/format';
import { aggregateRiderDashboard, type MonthBucket } from '../logic';

async function fetchAllMyRides() {
  const limit = 100;
  const first = await listMyRides({ page: 1, limit });
  const rides = [...first.items];
  const pages = Math.min(10, Math.ceil((first.meta?.total ?? rides.length) / limit));
  for (let page = 2; page <= pages; page += 1) {
    const next = await listMyRides({ page, limit });
    rides.push(...next.items);
  }
  return rides;
}

function BarChart({ months, field, format }: { months: MonthBucket[]; field: 'rides' | 'spending'; format: (value: number) => string }) {
  const max = Math.max(1, ...months.map((month) => month[field]));
  return (
    <div className="flex h-48 items-end gap-3" role="img" aria-label={months.map((month) => `${month.label}: ${format(month[field])}`).join(', ')}>
      {months.map((month) => (
        <div key={month.key} className="flex min-w-0 flex-1 flex-col items-center gap-2">
          <span className="text-xs font-bold text-[#14532d]">{format(month[field])}</span>
          <div className="flex h-32 w-full items-end rounded-t-2xl bg-[#eef8f1]">
            <div
              className={cn('w-full rounded-t-2xl transition-all', field === 'rides' ? 'bg-[#14532d]' : 'bg-emerald-500')}
              style={{ height: `${Math.max(month[field] > 0 ? 8 : 0, (month[field] / max) * 100)}%` }}
            />
          </div>
          <span className="text-xs font-medium text-slate-500">{month.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Bonus Rider dashboard. Every number is computed from GET /rides/my. */
export function RiderDashboard() {
  const { data: user } = useSession();
  const ridesQuery = useQuery({
    queryKey: ['rider', 'dashboard', 'my-rides'],
    queryFn: fetchAllMyRides,
    staleTime: 30_000,
  });

  if (ridesQuery.isLoading) return <PageSkeleton />;
  if (ridesQuery.isError) {
    return (
      <div className="space-y-4">
        <ErrorAlert error={ridesQuery.error} title="Could not load your dashboard" />
        <Button onClick={() => void ridesQuery.refetch()}>Try again</Button>
      </div>
    );
  }

  const rides = ridesQuery.data ?? [];
  const stats = aggregateRiderDashboard(rides, user?.id);

  return (
    <div className="space-y-5">
      <PageHeader className="mb-0" title="Rider dashboard" description="Your rides and spending, calculated from your real ride history." actions={<ButtonLink href="/rider" size="lg">Book a ride</ButtonLink>} />

      {rides.length === 0 ? (
        <Card>
          <EmptyState
            title="No rides yet"
            description="Book your first Bhorsha Ride and your monthly rides and spending charts will appear here."
            action={<ButtonLink href="/rider">Book a ride</ButtonLink>}
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Total rides', value: String(stats.totalRides), icon: Car },
              { label: 'Completed rides', value: String(stats.completedRides), icon: CheckCircle2 },
              { label: 'Total spending', value: formatTk(stats.totalSpending), icon: Banknote },
              { label: 'Average fare', value: formatTk(stats.averageFare), icon: ReceiptText },
            ].map(({ label, value, icon: Icon }) => (
              <Card key={label}>
                <CardBody className="flex items-center gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#14532d]"><Icon className="size-6" aria-hidden /></span>
                  <div><p className="text-sm text-slate-500">{label}</p><p className="text-2xl font-bold">{value}</p></div>
                </CardBody>
              </Card>
            ))}
          </div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[#dcf2e3] px-3.5 py-2 text-sm font-semibold text-[#14532d]">
            <Users className="size-4" aria-hidden /> {stats.sharedRides} shared ride{stats.sharedRides === 1 ? '' : 's'}
          </p>
          <div className="grid gap-5 xl:grid-cols-2">
            <Card>
              <CardHeader title="Rides per month" description="Last 6 months from your ride history." />
              <CardBody><BarChart months={stats.months} field="rides" format={(value) => String(value)} /></CardBody>
            </Card>
            <Card>
              <CardHeader title="Spending per month" description="Locked fares from completed rides only." />
              <CardBody><BarChart months={stats.months} field="spending" format={(value) => formatTk(value)} /></CardBody>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
