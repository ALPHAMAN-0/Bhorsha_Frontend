'use client';

import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { FilterChips, FilterNumber, ListState, Toolbar } from '@/features/ops/list';
import { useNow } from '@/features/ops/use-now';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { ApiError } from '@/lib/api/errors';
import { formatDateTime, formatRelative, humanize } from '@/lib/format';
import { dispatchFiltersToSearch, formatDistanceM, formatSeconds, groupByRound, parseDispatchFilters, responseSeconds } from '../filters';
import { useAttempts, useRideDispatch } from '../hooks';
import { ATTEMPT_STATUSES, type DispatchAttempt } from '../types';

const STATUS_CHIPS = ATTEMPT_STATUSES.map((value) => ({ value, label: humanize(value) }));

/** Who was offered which ride, and what they answered. With a ride number: the whole story of that ride. */
export function DispatchInspector() {
  const [filters, change] = useUrlFilters(parseDispatchFilters, dispatchFiltersToSearch);
  const attempts = useAttempts(filters);
  return (
    <>
      <Toolbar>
        <FilterNumber label="Ride" value={filters.rideId} onChange={(rideId) => change({ rideId })} />
        <FilterNumber label="Driver" value={filters.driverId} onChange={(driverId) => change({ driverId })} />
        <FilterChips label="Answer" all="Any" value={filters.status} options={STATUS_CHIPS} onChange={(status) => change({ status })} />
      </Toolbar>
      <div className="space-y-6">
        {filters.rideId !== undefined && <RideTimeline rideId={filters.rideId} />}
        <Card>
          <CardHeader title="Offers" description="Newest first" />
          <ListState
            query={attempts}
            what="the offers"
            isEmpty={({ pages }) => pages.every(({ items }) => items.length === 0)}
            empty={<EmptyState title="No offers match" description="Try another ride, driver or answer." />}
          >
            {({ pages }) => (
              <>
                <Offers offers={pages.flatMap(({ items }) => items)} />
                {attempts.hasNextPage && (
                  <div className="flex justify-center border-t border-line px-5 py-3">
                    <Button variant="secondary" size="sm" loading={attempts.isFetchingNextPage} onClick={() => void attempts.fetchNextPage()}>
                      Load older offers
                    </Button>
                  </div>
                )}
              </>
            )}
          </ListState>
        </Card>
      </div>
    </>
  );
}

function Driver({ offer }: { offer: DispatchAttempt }) {
  return (
    <>
      <span className="block text-sm font-semibold">{offer.driverName ?? `Driver #${offer.driverId}`}</span>
      {offer.driverName && <span className="block text-muted">#{offer.driverId}</span>}
    </>
  );
}

function Offers({ offers }: { offers: DispatchAttempt[] }) {
  const now = useNow(15_000);
  return (
    <Table>
      <THead>
        <tr>
          <TH>Driver</TH>
          <TH>Ride</TH>
          <TH>Round</TH>
          <TH>Offered</TH>
          <TH>Distance</TH>
          <TH>Drive to pick-up</TH>
          <TH>Answered in</TH>
          <TH>Answer</TH>
        </tr>
      </THead>
      <TBody>
        {offers.map((offer) => (
          <tr key={offer.id}>
            <TD>
              <Driver offer={offer} />
            </TD>
            <TD>
              <TextLink href={`/ops/dispatch?rideId=${offer.rideId}`} aria-label={`Every offer of ride ${offer.rideId}`}>
                #{offer.rideId}
              </TextLink>
            </TD>
            <TD>
              {offer.round}.{offer.sequence} <span className="text-muted">{humanize(offer.mode)}</span>
            </TD>
            <TD>{now ? formatRelative(offer.offeredAt, now) : ''}</TD>
            <TD>{formatDistanceM(offer.distanceM)}</TD>
            <TD>{formatSeconds(offer.etaSeconds)}</TD>
            <TD>{formatSeconds(responseSeconds(offer))}</TD>
            <TD>
              <StatusBadge status={offer.status} />
            </TD>
          </tr>
        ))}
      </TBody>
    </Table>
  );
}

function RideTimeline({ rideId }: { rideId: number }) {
  const ride = useRideDispatch(rideId);
  // 404: there is no such ride, or it was never offered to anyone.
  const unknown = ride.error instanceof ApiError && ride.error.status === 404;
  return (
    <Card>
      <CardHeader title={`Ride #${rideId}`} description="Every offer of this ride, in the order they were sent" />
      {unknown ? (
        <EmptyState title={`Ride #${rideId} was offered to nobody`} description="Check the number: this ride may not exist." />
      ) : (
        <ListState query={ride} what="this ride" isEmpty={() => false} empty={null}>
          {(data) => (
            <>
              <CardBody>
                <DetailList
                  items={[
                    { label: 'Ride', value: <StatusBadge status={data.rideStatus} /> },
                    { label: 'Search for a driver', value: <StatusBadge status={data.dispatchStatus} tone={data.dispatchStatus === 'ASSIGNED' ? 'green' : undefined} /> },
                    { label: 'Started', value: formatDateTime(data.startedAt) },
                    { label: 'Finished', value: formatDateTime(data.finishedAt) },
                    { label: 'Offers sent', value: data.attempts.length },
                  ]}
                />
              </CardBody>
              {groupByRound(data.attempts).map(({ round, attempts }) => (
                <section key={round} className="border-t border-line">
                  <h3 className="flex items-center gap-2 px-5 py-3 text-sm font-semibold text-ink">
                    Round {round} <Badge>{humanize(attempts[0].mode)}</Badge>
                  </h3>
                  <Round offers={attempts} />
                </section>
              ))}
            </>
          )}
        </ListState>
      )}
    </Card>
  );
}

function Round({ offers }: { offers: DispatchAttempt[] }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Order</TH>
          <TH>Driver</TH>
          <TH>Offered</TH>
          <TH>Open until</TH>
          <TH>Answered</TH>
          <TH>Took</TH>
          <TH>Distance</TH>
          <TH>Drive to pick-up</TH>
          <TH>Answer</TH>
        </tr>
      </THead>
      <TBody>
        {offers.map((offer) => (
          <tr key={offer.id}>
            <TD>{offer.sequence}</TD>
            <TD>
              <Driver offer={offer} />
            </TD>
            <TD>{formatDateTime(offer.offeredAt)}</TD>
            <TD>{formatDateTime(offer.expiresAt)}</TD>
            <TD>{formatDateTime(offer.respondedAt)}</TD>
            <TD>{formatSeconds(responseSeconds(offer))}</TD>
            <TD>{formatDistanceM(offer.distanceM)}</TD>
            <TD>{formatSeconds(offer.etaSeconds)}</TD>
            <TD>
              <StatusBadge status={offer.status} />
            </TD>
          </tr>
        ))}
      </TBody>
    </Table>
  );
}
