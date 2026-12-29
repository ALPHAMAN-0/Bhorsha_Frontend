'use client';

import { Car, Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { Input } from '@/components/ui/field';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useSession } from '@/features/identity/hooks';
import { filterOpsRides, opsStatusForFilter } from '@/features/rider/logic';
import { formatPoint, formatTk } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useAllRides } from '../hooks';
import type { RideStatus, RideView } from '../types';

type Chip = 'ALL' | 'LIVE' | 'COMPLETED' | 'CANCELLED' | 'WITH_CASE';

const CHIPS: { value: Chip; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'LIVE', label: 'Live now' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'WITH_CASE', label: 'With a case' },
];

/** A ride is live from the request until it completes or is cancelled. */
const LIVE_STATUSES: RideStatus[] = ['REQUESTED', 'OFFERING', 'ACCEPTED', 'ARRIVED', 'IN_PROGRESS', 'AWAITING_HANDOVER'];

/**
 * Names and case links are not in the current ride response type, so read them
 * defensively if the API starts sending them and fall back to ids otherwise.
 */
interface RideExtras {
  rider_name?: string | null;
  driver_name?: string | null;
  has_case?: boolean;
  case_id?: number | null;
  cases?: unknown[];
}

function extras(ride: RideView): RideExtras {
  return ride as RideView & RideExtras;
}

function riderName(ride: RideView): string {
  const seat = ride.passengers[0] as (RideView['passengers'][number] & { rider_name?: string | null; full_name?: string | null }) | undefined;
  const name = extras(ride).rider_name ?? seat?.rider_name ?? seat?.full_name;
  if (name) return name;
  return seat ? `Rider #${seat.rider_id}` : '—';
}

function driverName(ride: RideView): string {
  const name = extras(ride).driver_name;
  if (name) return name;
  return ride.driver_id ? `Driver #${ride.driver_id}` : '—';
}

function hasCase(ride: RideView): boolean {
  const extra = extras(ride);
  return Boolean(extra.has_case || extra.case_id || (extra.cases && extra.cases.length > 0));
}

function matchesChip(ride: RideView, chip: Chip): boolean {
  if (chip === 'LIVE') return LIVE_STATUSES.includes(ride.status);
  if (chip === 'WITH_CASE') return hasCase(ride);
  return true;
}

/**
 * O05 Rides: every trip for Support Officers and Admins (GET /rides).
 * Completed/Cancelled filter on the server; Live now / With a case and the
 * search check the loaded page, because the API takes one status and has no
 * search or case parameter yet.
 */
export function OpsRidesView() {
  const { data: user, isPending: sessionLoading } = useSession();
  const [chip, setChip] = useState<Chip>('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const isStaff = user?.role === 'ADMIN' || user?.role === 'SUPPORT';
  const serverStatus = chip === 'COMPLETED' || chip === 'CANCELLED' ? opsStatusForFilter(chip) : undefined;

  const ridesQuery = useAllRides(
    {
      page,
      limit,
      ...(serverStatus ? { status: serverStatus } : {}),
    },
    Boolean(isStaff),
  );

  const heading = (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight text-[#10231b] sm:text-4xl">Rides</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">Every trip, with the fare locked at booking.</p>
      </div>
      <label className="relative block w-full max-w-xs shrink-0 sm:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <Input
          aria-label="Search rides"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by ride, rider or driver"
          className="pl-9"
        />
      </label>
    </div>
  );

  if (sessionLoading) {
    return (
      <div className="space-y-5">
        {heading}
        <PageSkeleton />
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="space-y-5">
        {heading}
        <Alert tone="error" title="Restricted to Support Officers and Admins" />
      </div>
    );
  }

  const loadedItems = ridesQuery.data?.items ?? [];
  const items = filterOpsRides(loadedItems, 'ALL', debouncedSearch).filter((ride) => matchesChip(ride, chip));

  return (
    <div className="space-y-5">
      {heading}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter rides">
        {CHIPS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={chip === value}
onClick={() => { setChip(value); setPage(1); }}
            className={cn(
              'h-10 rounded-full px-4 text-sm font-semibold transition-colors',
              chip === value
                ? 'bg-[#0B7266] text-white'
                : 'bg-white text-slate-600 ring-1 ring-emerald-950/10 ring-inset hover:bg-[#eef8f1] hover:text-[#10231b]',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <Card>
        <CardBody className="p-0">
          {ridesQuery.isLoading ? (
            <div className="p-5">
              <PageSkeleton />
            </div>
          ) : ridesQuery.isError ? (
            <div className="p-5">
              <ErrorAlert error={ridesQuery.error} title="Could not load rides" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState icon={<Car className="size-5" aria-hidden />} title="No rides found" />
          ) : (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>RIDE</TH>
                    <TH>ROUTE</TH>
                    <TH>RIDER</TH>
                    <TH>DRIVER</TH>
                    <TH>FARE</TH>
                    <TH>STATUS</TH>
                  </tr>
                </THead>
                <TBody>
                  {items.map((ride) => {
                    const seat = ride.passengers[0];
                    const fare = ride.passengers.reduce((sum, passenger) => sum + (passenger.fare_bdt ?? 0), 0);
                    return (
                      <tr key={ride.id} className="hover:bg-[#eef8f1]/70">
                        <TD className="font-semibold whitespace-nowrap text-slate-900">
                          <Link href={`/ops/rides/${ride.id}`} className="text-[#0B7266] underline-offset-2 hover:underline">
                            #{ride.id}
                          </Link>
                        </TD>
                        <TD className="min-w-52">
                          <Link href={`/ops/rides/${ride.id}`} className="font-medium text-slate-900 underline-offset-2 hover:underline">
                            {seat?.origin ?? formatPoint(seat?.pickup)} → {seat?.destination ?? formatPoint(seat?.drop)}
                          </Link>
                        </TD>
                        <TD className="whitespace-nowrap">
                          {riderName(ride)}
                        </TD>
                        <TD className="whitespace-nowrap">{driverName(ride)}</TD>
                        <TD className="font-semibold whitespace-nowrap text-slate-900">{fare > 0 ? formatTk(fare) : '—'}</TD>
                        <TD className="whitespace-nowrap">
                          <StatusBadge status={ride.status} />
                        </TD>
                      </tr>
                    );
                  })}
                </TBody>
              </Table>
              {(() => {
                const total = ridesQuery.data?.meta?.total ?? loadedItems.length;
                const pages = Math.max(1, Math.ceil(total / limit));
                if (pages <= 1) return null;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4">
                    <Button variant="secondary" disabled={page <= 1 || ridesQuery.isFetching} onClick={() => setPage(page - 1)}>
                      Previous
                    </Button>
                    <span className="text-sm text-slate-600">Page {page} of {pages}</span>
                    <Button variant="secondary" disabled={page >= pages || ridesQuery.isFetching} onClick={() => setPage(page + 1)}>
                      Next
                    </Button>
                  </div>
                );
              })()}
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
