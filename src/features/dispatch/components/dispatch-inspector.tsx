'use client';

import { Info } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useMemo } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Input, Select } from '@/components/ui/field';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { ApiError } from '@/lib/api/errors';
import { formatDateTime, formatRelative, humanize } from '@/lib/format';
import { dispatchFiltersToSearch, formatDistanceM, formatSeconds, groupByRound, parseDispatchFilters, responseSeconds } from '../filters';
import { useAttempts, useRideDispatch } from '../hooks';
import { ATTEMPT_STATUSES, type DispatchAttempt } from '../types';

/** True when the backend answered 404: the dispatch endpoints are not deployed there yet. */
function notDeployed(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

function NotDeployed() {
  return (
    <EmptyState
      icon={<Info className="size-5" aria-hidden />}
      title="Dispatch data is not available yet"
      description="The API answered 404 for the dispatch inspector. The backend running here may not include it yet; update and restart it."
    />
  );
}

export function DispatchInspector() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseDispatchFilters(searchParams), [searchParams]);
  const attempts = useAttempts(filters);

  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = parseDispatchFilters({ get: (name) => (data.get(name) as string | null) || null });
    router.replace(`${pathname}${dispatchFiltersToSearch(next)}`, { scroll: false });
  };

  const rows = attempts.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="space-y-6">
      {filters.rideId !== undefined && <RideTimeline rideId={filters.rideId} />}

      <Card>
        <CardHeader title="Recent attempts" description="Every offer of a ride to a driver, newest first." />
        {/* Remounted when the URL changes, so the inputs always match it. */}
        <form
          key={searchParams.toString()}
          onSubmit={apply}
          className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4"
        >
          <Field label="Ride id" className="w-32">
            <Input name="rideId" inputMode="numeric" pattern="[0-9]*" defaultValue={filters.rideId ?? ''} />
          </Field>
          <Field label="Driver id" className="w-32">
            <Input name="driverId" inputMode="numeric" pattern="[0-9]*" defaultValue={filters.driverId ?? ''} />
          </Field>
          <Field label="Status" className="w-44">
            <Select name="status" defaultValue={filters.status ?? ''}>
              <option value="">Any status</option>
              {ATTEMPT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {humanize(status)}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit">Apply</Button>
          <Link
            href={pathname}
            className="inline-flex h-10 items-center px-2 text-sm text-slate-600 underline underline-offset-2 hover:text-slate-900"
          >
            Clear
          </Link>
        </form>

        {attempts.isPending ? (
          <CardBody className="space-y-2" aria-busy>
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardBody>
        ) : attempts.error ? (
          notDeployed(attempts.error) ? (
            <NotDeployed />
          ) : (
            <CardBody className="space-y-3">
              <ErrorAlert error={attempts.error} title="Could not load the attempts" />
              <Button variant="secondary" onClick={() => void attempts.refetch()}>
                Try again
              </Button>
            </CardBody>
          )
        ) : rows.length === 0 ? (
          <EmptyState title="No attempts found" description="Nothing matches these filters." />
        ) : (
          <>
            <AttemptsTable rows={rows} />
            {attempts.hasNextPage && (
              <div className="flex justify-center border-t border-slate-100 px-4 py-3">
                <Button variant="secondary" size="sm" loading={attempts.isFetchingNextPage} onClick={() => void attempts.fetchNextPage()}>
                  Load older attempts
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function AttemptsTable({ rows }: { rows: DispatchAttempt[] }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Offered</TH>
          <TH>Ride</TH>
          <TH>Driver</TH>
          <TH>Round</TH>
          <TH>Mode</TH>
          <TH>Status</TH>
          <TH>Distance</TH>
          <TH>ETA</TH>
          <TH>Answered in</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((attempt) => (
          <tr key={attempt.id}>
            <TD className="whitespace-nowrap">{formatRelative(attempt.offeredAt)}</TD>
            <TD>
              <Link href={`/ops/dispatch?rideId=${attempt.rideId}`} className="font-medium text-teal-800 underline underline-offset-2">
                #{attempt.rideId}
              </Link>
            </TD>
            <TD>
              #{attempt.driverId}
              {attempt.driverName && <span className="ml-1 text-slate-500">{attempt.driverName}</span>}
            </TD>
            <TD>
              {attempt.round}.{attempt.sequence}
            </TD>
            <TD>{humanize(attempt.mode)}</TD>
            <TD>
              <StatusBadge status={attempt.status} />
            </TD>
            <TD>{formatDistanceM(attempt.distanceM)}</TD>
            <TD>{formatSeconds(attempt.etaSeconds)}</TD>
            <TD>{formatSeconds(responseSeconds(attempt))}</TD>
          </tr>
        ))}
      </TBody>
    </Table>
  );
}

function RideTimeline({ rideId }: { rideId: number }) {
  const { data, error, isPending, refetch } = useRideDispatch(rideId);

  return (
    <Card>
      <CardHeader title={`Ride #${rideId} timeline`} description="Offers by round, in the order they were sent." />
      {isPending ? (
        <CardBody>
          <Skeleton className="h-32 w-full" />
        </CardBody>
      ) : error ? (
        error instanceof ApiError && error.status === 404 ? (
          <EmptyState
            title={`No dispatch record for ride #${rideId}`}
            description="Either the ride does not exist or has not been offered to anyone, or the backend running here does not include the dispatch inspector yet."
          />
        ) : (
          <CardBody className="space-y-3">
            <ErrorAlert error={error} title="Could not load the timeline" />
            <Button variant="secondary" onClick={() => void refetch()}>
              Try again
            </Button>
          </CardBody>
        )
      ) : (
        <>
          <CardBody>
            <DetailList
              items={[
                { label: 'Ride status', value: <StatusBadge status={data.rideStatus} /> },
                { label: 'Dispatch', value: <StatusBadge status={data.dispatchStatus} tone={data.dispatchStatus === 'ASSIGNED' ? 'green' : undefined} /> },
                { label: 'Started', value: formatDateTime(data.startedAt) },
                { label: 'Finished', value: formatDateTime(data.finishedAt) },
                { label: 'Offers sent', value: data.attempts.length },
              ]}
            />
          </CardBody>
          {data.attempts.length === 0 ? (
            <EmptyState title="No offers yet" description="Nobody has been offered this ride." />
          ) : (
            <ol className="space-y-4 border-t border-slate-100 px-5 py-4">
              {groupByRound(data.attempts).map(({ round, attempts }) => (
                <li key={round}>
                  <h3 className="mb-2 text-sm font-semibold text-slate-900">
                    Round {round} <Badge className="ml-1">{humanize(attempts[0].mode)}</Badge>
                  </h3>
                  <Table>
                    <THead>
                      <tr>
                        <TH>Seq</TH>
                        <TH>Driver</TH>
                        <TH>Status</TH>
                        <TH>Offered</TH>
                        <TH>Expires</TH>
                        <TH>Answered</TH>
                        <TH>Took</TH>
                        <TH>Distance</TH>
                        <TH>ETA</TH>
                      </tr>
                    </THead>
                    <TBody>
                      {attempts.map((attempt) => (
                        <tr key={attempt.id}>
                          <TD>{attempt.sequence}</TD>
                          <TD>
                            #{attempt.driverId}
                            {attempt.driverName && <span className="ml-1 text-slate-500">{attempt.driverName}</span>}
                          </TD>
                          <TD>
                            <StatusBadge status={attempt.status} />
                          </TD>
                          <TD className="whitespace-nowrap">{formatDateTime(attempt.offeredAt)}</TD>
                          <TD className="whitespace-nowrap">{formatDateTime(attempt.expiresAt)}</TD>
                          <TD className="whitespace-nowrap">{formatDateTime(attempt.respondedAt)}</TD>
                          <TD>{formatSeconds(responseSeconds(attempt))}</TD>
                          <TD>{formatDistanceM(attempt.distanceM)}</TD>
                          <TD>{formatSeconds(attempt.etaSeconds)}</TD>
                        </tr>
                      ))}
                    </TBody>
                  </Table>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Card>
  );
}
