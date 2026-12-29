'use client';

import { Circle, CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { UserRef } from '@/features/ops/user-ref';
import { ApiError } from '@/lib/api/errors';
import { cn } from '@/lib/cn';
import { formatDateTime, formatKm, formatPoint, formatTk } from '@/lib/format';
import { ridersPay } from '../filters';
import { useRide } from '../hooks';
import { DRIVEN_RIDE_STATUSES, driverName, type PassengerView, type RideCancelReason, riderName, type RideView } from '../types';
import { useDriverLocation } from '../use-ride-live';
import { DhakaMap } from './dhaka-map';
import { paymentItems } from './trip-receipt-card';

const ALL_RIDES = { href: '/ops/rides', label: 'All rides' };

/** O06: one ride for an officer. Everything here is in the answer of GET /rides/{id}. */
export function OpsRide({ id }: { id: number }) {
  const rideQuery = useRide(id);
  const ride = rideQuery.data;
  if (rideQuery.isPending) return <RideSkeleton />;
  if (!ride) {
    return (
      <>
        <PageHeader title={`Ride #${id}`} back={ALL_RIDES} />
        {rideQuery.error instanceof ApiError && rideQuery.error.status === 404 ? (
          <EmptyState title={`Ride #${id} was not found`} description="Check the number, or look for it in the list." />
        ) : (
          <div className="space-y-3">
            <ErrorAlert error={rideQuery.error} title="Could not load the ride" />
            <Button variant="secondary" onClick={() => void rideQuery.refetch()}>
              Try again
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            Ride #{ride.id} <StatusBadge status={ride.status} />
          </span>
        }
        description={`Booked ${formatDateTime(ride.created_at)}. The fare was locked then.`}
        back={ALL_RIDES}
        actions={
          <ButtonLink href={`/ops/dispatch?rideId=${ride.id}`} variant="secondary">
            Who was asked to drive
          </ButtonLink>
        }
      />
      <ErrorAlert error={rideQuery.error} title="The last update failed" className="mb-5" />
      <Facts ride={ride} />
    </>
  );
}

function Facts({ ride }: { ride: RideView }) {
  const [shownId, setShownId] = useState(ride.passengers[0]?.id);
  const shown = ride.passengers.find((seat) => seat.id === shownId) ?? ride.passengers[0];
  const driver = useDriverLocation(ride.id, DRIVEN_RIDE_STATUSES.includes(ride.status), false).data;
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(24rem,1fr)] xl:items-start">
      <div className="space-y-5">
        <DhakaMap pickup={shown?.pickup} dropoff={shown?.drop} driver={driver} className="h-80 lg:h-[28rem]" />
        <Card>
          <CardHeader title="Steps" />
          <CardBody>
            <Steps ride={ride} />
          </CardBody>
        </Card>
      </div>
      <div className="space-y-5">
        <Card>
          <CardHeader title="Ride" />
          <CardBody>
            <DetailList
              items={[
                { label: 'Vehicle', value: VEHICLE_LABEL[ride.vehicle_type] },
                { label: 'Kind', value: [ride.is_shared ? 'Shared' : 'Solo', ride.women_only && 'women only'].filter(Boolean).join(', ') },
                { label: 'Seats taken', value: `${ride.seats_total - ride.seats_free} of ${ride.seats_total}` },
                { label: 'Riders pay together', value: formatTk(ridersPay(ride)) },
              ]}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Driver" />
          <CardBody>
            {ride.driver_id === null ? (
              <p className="text-sm text-muted">No driver yet.</p>
            ) : (
              <DetailList
                items={[
                  { label: 'Name', value: driverName(ride) },
                  { label: 'Account', value: <UserRef id={ride.driver_id} /> },
                  { label: 'Rating', value: stars(ride.driver_rating) },
                  { label: 'Number plate', value: ride.vehicle_reg_no ?? '—' },
                ]}
              />
            )}
          </CardBody>
        </Card>
        {ride.passengers.map((seat) => (
          <Rider key={seat.id} seat={seat} onShow={ride.passengers.length > 1 && seat !== shown ? () => setShownId(seat.id) : undefined} />
        ))}
      </div>
    </div>
  );
}

const stars = (rating: number | null | undefined): string => (rating == null ? 'Nobody has rated them yet' : `${rating.toFixed(1)} of 5 stars`);

/** One seat: whose it is, from where to where, and what it costs. */
function Rider({ seat, onShow }: { seat: PassengerView; onShow?: () => void }) {
  const isUnderLimit = seat.fare_bdt !== undefined && seat.ceiling_bdt !== undefined && seat.fare_bdt <= seat.ceiling_bdt;
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {riderName(seat)} <StatusBadge status={seat.status} />
          </span>
        }
        actions={
          onShow && (
            <Button size="sm" variant="secondary" onClick={onShow}>
              Show on the map
            </Button>
          )
        }
      />
      <CardBody className="space-y-4">
        <DetailList
          items={[
            { label: 'Account', value: <UserRef id={seat.rider_id} /> },
            { label: 'Rating', value: stars(seat.rider_rating) },
            { label: 'From', value: seat.origin ?? formatPoint(seat.pickup) },
            { label: 'To', value: seat.destination ?? formatPoint(seat.drop) },
            { label: 'Distance', value: formatKm(seat.distance_km) },
            { label: 'Seats', value: String(seat.seats) },
            { label: 'Fare, locked at booking', value: formatTk(seat.fare_bdt) },
            { label: 'Legal limit (BRTA)', value: formatTk(seat.ceiling_bdt) },
            ...(seat.payment ? paymentItems(seat.payment) : []),
          ]}
        />
        {seat.ceiling_bdt !== undefined && (
          <Badge tone={isUnderLimit ? 'green' : 'red'}>{isUnderLimit ? 'Not above the legal limit' : 'Above the legal limit'}</Badge>
        )}
      </CardBody>
    </Card>
  );
}

/** What has happened, and when. A ride that was cancelled does not show the steps it never reached. */
function Steps({ ride }: { ride: RideView }) {
  const arrivals = ride.passengers.flatMap(({ arrived_at }) => arrived_at ?? []).sort((a, b) => Date.parse(a) - Date.parse(b));
  const steps = [
    { label: 'Booked', at: ride.created_at },
    { label: 'A driver took it', at: ride.accepted_at },
    { label: 'The driver was at the pickup', at: arrivals[0] ?? null },
    { label: 'The PIN was right, the trip started', at: ride.started_at },
    { label: 'Finished', at: ride.completed_at },
  ];
  const isCancelled = ride.status === 'CANCELLED';
  return (
    <div className="space-y-4">
      <ol className="space-y-3.5">
        {steps
          .filter(({ at }) => at || !isCancelled)
          .map(({ label, at }) => {
            const Icon = at ? CircleCheck : Circle;
            return (
              <li key={label} className="flex items-start gap-3">
                <Icon className={cn('mt-0.5 size-5 shrink-0', at ? 'text-good' : 'text-field')} aria-hidden />
                <p className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-4 text-sm">
                  <span className={at ? 'font-semibold text-ink' : 'text-muted'}>
                    {label}
                    {!at && <span className="sr-only">: not yet</span>}
                  </span>
                  {at && <span className="text-muted">{formatDateTime(at)}</span>}
                </p>
              </li>
            );
          })}
      </ol>
      {isCancelled && (
        <Alert tone="warning" title={`Cancelled ${formatDateTime(ride.cancelled_at)}`}>
          {ride.cancel_reason ? OFFICE_REASON[ride.cancel_reason] : 'No reason was saved.'}
        </Alert>
      )}
    </div>
  );
}

/** CANCEL_TEXT tells the rider. This tells an officer. */
const OFFICE_REASON: Record<RideCancelReason, string> = {
  RIDER_CANCELLED: 'The rider cancelled.',
  DRIVER_CANCELLED: 'The driver cancelled.',
  NO_DRIVER_FOUND: 'No driver was found.',
  HANDOVER_FAILED: 'The vehicle broke down and no other driver could take over.',
  JOINED_ANOTHER_RIDE: 'The rider joined a shared ride instead.',
};

export function RideSkeleton() {
  return (
    <>
      <PageHeader title={<Skeleton className="h-8 w-56" />} description={<Skeleton className="h-4.5 w-72" />} back={ALL_RIDES} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(24rem,1fr)] xl:items-start">
        <Skeleton className="h-80 w-full lg:h-[28rem]" />
        <Skeleton className="h-96 w-full" />
      </div>
    </>
  );
}
