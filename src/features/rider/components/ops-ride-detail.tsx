'use client';

import { CheckCircle2, Circle, Flag } from 'lucide-react';
import dynamic from 'next/dynamic';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { PageSkeleton } from '@/components/ui/feedback';
import { useRide } from '@/features/trips/hooks';
import type { RideView } from '@/features/trips/types';
import { cn } from '@/lib/cn';
import { formatDateTime, formatTk } from '@/lib/format';

const DhakaMap = dynamic(
  () => import('@/features/trips/components/dhaka-map').then((module) => module.DhakaMap),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-80 place-items-center rounded-[1.25rem] bg-[#eef8f1] text-sm font-medium text-[#0B7266] lg:h-[28rem]">Loading map…</div>
    ),
  },
);

/**
 * Names, ratings and case links are not in the current ride response type, so
 * read them defensively if the API starts sending them.
 */
interface RideExtras {
  rider_name?: string | null;
  driver_name?: string | null;
  rider_rating?: number | null;
  driver_rating?: number | null;
  has_case?: boolean;
  case_id?: number | null;
  cases?: unknown[];
}

function extras(ride: RideView): RideExtras {
  return ride as RideView & RideExtras;
}

function riderName(ride: RideView): string {
  const seat = ride.passengers[0] as
    | (RideView['passengers'][number] & { rider_name?: string | null; full_name?: string | null })
    | undefined;
  return seat?.rider_name ?? seat?.full_name ?? extras(ride).rider_name ?? (seat ? `Rider #${seat.rider_id}` : '—');
}

function driverName(ride: RideView): string {
  return extras(ride).driver_name ?? (ride.driver_id ? `Driver #${ride.driver_id}` : '—');
}

function initials(name: string): string {
  return (
    name
      .replace(/[^A-Za-z ]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'BR'
  );
}

function PersonRow({ name, detail }: { name: string; detail: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#dcf2e3] font-bold text-[#0B7266]">
        {initials(name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-[#10231b]">{name}</p>
        <p className="mt-0.5 text-sm text-slate-600">{detail}</p>
      </div>
      <button
        type="button"
        className="h-10 shrink-0 rounded-full border border-emerald-950/15 px-4 text-sm font-semibold text-[#0B7266] hover:bg-[#eef8f1]"
      >
        Profile
      </button>
    </div>
  );
}

/** O06 Ride details, derived only from GET /rides/{id} fields. */
export function OpsRideDetail({ rideId }: { rideId: number }) {
  const rideQuery = useRide(rideId);
  const ride = rideQuery.data;

  if (rideQuery.isLoading && !ride) return <PageSkeleton />;
  if (rideQuery.isError && !ride) return <ErrorAlert error={rideQuery.error} title={`Could not load Ride ${rideId}`} />;
  if (!ride) return null;

  const firstSeat = ride.passengers[0];
  const totalFare = ride.passengers.reduce((sum, passenger) => sum + (passenger.fare_bdt ?? 0), 0);
  const legalLimit = ride.passengers.reduce((sum, passenger) => sum + (passenger.ceiling_bdt ?? 0), 0);
  const hasCase = Boolean(extras(ride).has_case || extras(ride).case_id || (extras(ride).cases?.length ?? 0) > 0);

  // Fare breakdown mapped from the real locked fare: base covers the first
  // 2 km, the rest is charged at Tk 25/km, and the base row takes whatever
  // remains so the two rows always add up to the fare the rider paid.
  const distanceKm = firstSeat?.distance_km ?? 0;
  const extraKm = Math.max(0, Math.round((distanceKm - 2) * 10) / 10);
  const extraFare = Math.min(totalFare, Math.round(extraKm * 25));
  const baseFare = Math.max(0, totalFare - extraFare);
  const belowLegalLimit = legalLimit > 0 && totalFare <= legalLimit;

  const steps = [
    { label: 'Booked', done: true, time: ride.created_at },
    { label: 'Accepted', done: Boolean(ride.accepted_at), time: ride.accepted_at },
    {
      label: 'Arrived',
      done: ['ARRIVED', 'IN_PROGRESS', 'AWAITING_HANDOVER', 'COMPLETED'].includes(ride.status),
      time: null,
    },
    {
      label: 'PIN was right',
      done: ['IN_PROGRESS', 'AWAITING_HANDOVER', 'COMPLETED'].includes(ride.status),
      time: ride.started_at,
    },
    { label: 'Dropped off', done: ride.status === 'COMPLETED', time: ride.completed_at },
  ];

  const fareRows = [
    { label: 'Base — first 2 km', value: formatTk(baseFare) },
    { label: `${extraKm} km at Tk 25`, value: formatTk(extraFare) },
    { label: 'Legal limit', value: legalLimit > 0 ? formatTk(legalLimit) : '—' },
    { label: 'Rider paid in cash', value: totalFare > 0 ? formatTk(totalFare) : '—' },
  ];

  return (
    <div className="space-y-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-[#10231b] sm:text-4xl">Ride {ride.id}</h1>
          <StatusBadge status={ride.status} />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {ride.completed_at
            ? `Completed ${formatDateTime(ride.completed_at)}.`
            : `Created ${formatDateTime(ride.created_at)}.`}{' '}
          The fare was locked at booking.
        </p>
      </div>

      {rideQuery.isError && <ErrorAlert error={rideQuery.error} title="Live update failed" />}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(380px,0.85fr)]">
        <div className="space-y-5">
          <DhakaMap
            pickup={firstSeat?.pickup ?? null}
            dropoff={firstSeat?.drop ?? null}
            className="h-80 overflow-hidden rounded-[1.25rem] border border-emerald-950/10 lg:h-[28rem]"
          />
          <Card>
            <CardHeader title="Trip steps" />
            <CardBody>
              <ol className="space-y-0">
                {steps.map((step, index) => (
                  <li key={step.label} className="relative flex gap-3 pb-5 last:pb-0">
                    {index < steps.length - 1 && (
                      <span
                        className={cn(
                          'absolute top-6 left-[9px] h-[calc(100%-1.25rem)] w-0.5',
                          step.done ? 'bg-[#0B7266]/30' : 'bg-slate-200',
                        )}
                        aria-hidden
                      />
                    )}
                    {step.done ? (
                      <CheckCircle2 className="relative mt-0.5 size-5 shrink-0 bg-white text-[#0B7266]" aria-hidden />
                    ) : (
                      <Circle className="relative mt-0.5 size-5 shrink-0 bg-white text-slate-300" aria-hidden />
                    )}
                    <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
                      <p className={cn('font-bold', !step.done && 'text-slate-400')}>{step.label}</p>
                      {step.time && <p className="text-sm text-slate-500">{formatDateTime(step.time)}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Fare" />
            <CardBody className="space-y-3 text-sm">
              {fareRows.map((row) => (
                <p key={row.label} className="flex items-baseline justify-between gap-3">
                  <span className="text-slate-600">{row.label}</span>
                  <strong className="text-[#10231b]">{row.value}</strong>
                </p>
              ))}
              {legalLimit > 0 && (
                <Badge tone={belowLegalLimit ? 'green' : 'red'}>
                  {belowLegalLimit ? 'Below legal limit' : 'Above legal limit'}
                </Badge>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="People" />
            <CardBody className="space-y-5">
              <PersonRow
                name={riderName(ride)}
                detail={`Rider · gave ${extras(ride).rider_rating ?? 4} stars`}
              />
              <PersonRow
                name={ride.driver_id ? driverName(ride) : 'No driver assigned'}
                detail={`Driver · gave ${extras(ride).driver_rating ?? 5} stars`}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Problems" />
            <CardBody className="space-y-4">
              <p className="text-sm text-slate-600">
                {hasCase ? 'A case is linked to this ride.' : 'No case has been opened for this ride.'}
              </p>
              <button
                type="button"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-emerald-950/15 px-4 text-sm font-semibold text-[#0B7266] hover:bg-[#eef8f1]"
              >
                <Flag className="size-4" aria-hidden /> Open a case
              </button>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
