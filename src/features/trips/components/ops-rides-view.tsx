'use client';

import { useRouter } from 'next/navigation';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { FilterNumber, FilterSelect, ListState, Toolbar } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { formatDateTime, formatPoint, formatTk } from '@/lib/format';
import { parseRideFilters, ridersPay, rideFiltersToSearch } from '../filters';
import { useAllRides } from '../hooks';
import { driverName, RIDE_STATUSES, type RideView, riderName } from '../types';

/** O05: every ride on the platform, newest first, with the fare that was locked at booking. */
export function OpsRidesView() {
  const router = useRouter();
  const [filters, change] = useUrlFilters(parseRideFilters, rideFiltersToSearch);
  const rides = useAllRides(filters);
  return (
    <>
      <Toolbar>
        <FilterSelect label="Status" any="Any status" value={filters.status} options={RIDE_STATUSES} onChange={(status) => change({ status })} />
        {/* The API has no search for rides. Whoever calls the office can tell the number of their ride. */}
        <FilterNumber label="Open ride number" value={undefined} onChange={(id) => id && router.push(`/ops/rides/${id}`)} />
      </Toolbar>
      <Card>
        <ListState
          query={rides}
          what="the rides"
          isEmpty={({ items }) => items.length === 0}
          empty={<EmptyState title="No rides match" description={filters.status ? 'Choose another status.' : 'Nobody has booked a ride yet.'} />}
        >
          {({ items, meta }) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>Ride</TH>
                    <TH>Route</TH>
                    <TH>Riders</TH>
                    <TH>Driver</TH>
                    <TH>Fare</TH>
                    <TH>Status</TH>
                    <TH>
                      <span className="sr-only">Open</span>
                    </TH>
                  </tr>
                </THead>
                <TBody>
                  {items.map((ride) => (
                    <Row key={ride.id} ride={ride} />
                  ))}
                </TBody>
              </Table>
              <Pagination {...meta} what="rides" onPage={(page) => change({ page })} />
            </>
          )}
        </ListState>
      </Card>
    </>
  );
}

function Row({ ride }: { ride: RideView }) {
  const [first, ...others] = ride.passengers;
  const fare = ridersPay(ride);
  return (
    <tr>
      <TD className="whitespace-nowrap">
        <span className="block text-sm font-semibold">#{ride.id}</span>
        <span className="block text-muted">{formatDateTime(ride.created_at)}</span>
      </TD>
      <TD>
        <span className="block w-60">{first ? `${first.origin ?? formatPoint(first.pickup)} to ${first.destination ?? formatPoint(first.drop)}` : '—'}</span>
      </TD>
      <TD className="whitespace-nowrap">
        <span className="block">{first ? riderName(first) : '—'}</span>
        {others.length > 0 && <span className="block text-muted">and {others.length} more</span>}
      </TD>
      <TD className="whitespace-nowrap">
        <span className="block">{ride.driver_id === null ? 'None yet' : driverName(ride)}</span>
        <span className="block text-muted">{ride.vehicle_reg_no ?? VEHICLE_LABEL[ride.vehicle_type]}</span>
      </TD>
      <TD className="font-semibold whitespace-nowrap">{fare === null ? '—' : formatTk(fare)}</TD>
      <TD>
        <span className="flex flex-col items-start gap-1">
          <StatusBadge status={ride.status} />
          {ride.is_shared && <Badge tone="teal">Shared</Badge>}
        </span>
      </TD>
      <TD className="text-right">
        <TextLink href={`/ops/rides/${ride.id}`} aria-label={`Open ride ${ride.id}`}>
          Open
        </TextLink>
      </TD>
    </tr>
  );
}
