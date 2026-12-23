'use client';

import { Ban, Car, CheckCircle2, Compass, KeyRound, MapPin, ShieldAlert, Users } from 'lucide-react';
import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { PageSkeleton } from '@/components/ui/feedback';
import { SosButton } from '@/features/safety/components/sos-button';
import { GOOGLE_MAPS_API_KEY } from '@/features/geo/config';
import { MapsProvider } from '@/features/geo/components/maps-provider';
import { RideMap } from '@/features/geo/components/ride-map';
import { cn } from '@/lib/cn';
import { formatDateTime, formatKm, formatPoint, formatTk } from '@/lib/format';
import { useCancelRide, useRide } from '../hooks';
import { isTripOverForRider, mySeat, type RideView } from '../types';
import { DhakaMap } from './dhaka-map';
import { LivePollIndicator } from './live-poll-indicator';
import { TripReceiptCard } from './trip-receipt-card';

const STEPS = [
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'ACCEPTED', label: 'Driver matched' },
  { key: 'ARRIVED', label: 'Driver arrived' },
  { key: 'IN_PROGRESS', label: 'On the trip' },
  { key: 'COMPLETED', label: 'Completed' },
] as const;

function stepIndexFor(status: RideView['status']): number {
  if (status === 'OFFERING') return 0;
  if (status === 'AWAITING_HANDOVER') return 3;
  const idx = STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

/**
 * R4 · Driver arriving & R5 · On the trip (transitioning automatically to R8
 * · Receipt once completed or dropped off). Polls GET /rides/:id while active.
 */
export function ActiveRidePanel({
  rideId,
  initialRide,
  viewerId,
  onClear,
}: {
  rideId: number;
  initialRide?: RideView;
  viewerId?: number;
  onClear?: () => void;
}) {
  const rideQuery = useRide(rideId);
  const cancelMutation = useCancelRide();
  const [cancelOpen, setCancelOpen] = useState(false);

  const ride = rideQuery.data ?? initialRide;
  if (rideQuery.isLoading && !ride) {
    return <PageSkeleton />;
  }
  if (rideQuery.isError && !ride) {
    return <ErrorAlert error={rideQuery.error} title={`Could not load Ride #${rideId}`} />;
  }
  if (!ride) return null;

  const seat = mySeat(ride, viewerId);

  // R8 · Receipt when ride is completed or rider's seat has been dropped off
  if (isTripOverForRider(ride, viewerId)) {
    return <TripReceiptCard ride={ride} viewerId={viewerId} onBookAnother={onClear} />;
  }

  // Cancelled ride summary
  if (ride.status === 'CANCELLED' || seat?.status === 'CANCELLED' || seat?.status === 'NO_SHOW') {
    return (
      <Card>
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <span>Ride #{ride.id}</span>
              <StatusBadge status={seat?.status === 'NO_SHOW' ? 'NO_SHOW' : 'CANCELLED'} />
            </span>
          }
          description={
            ride.cancelled_at
              ? `Cancelled ${formatDateTime(ride.cancelled_at)}`
              : 'This seat is no longer active.'
          }
          actions={
            onClear && (
              <Button variant="primary" size="sm" onClick={onClear}>
                Book a new ride
              </Button>
            )
          }
        />
      </Card>
    );
  }

  const currentIdx = stepIndexFor(ride.status);
  const canCancel = seat?.status === 'CONFIRMED';
  const showPin = Boolean(seat?.pickup_pin && seat?.status === 'CONFIRMED');
  const originText = seat?.origin ?? (seat?.pickup ? formatPoint(seat.pickup) : 'Pickup point');
  const destText = seat?.destination ?? (seat?.drop ? formatPoint(seat.drop) : 'Drop-off point');
  const coRiders = ride.passengers.filter((p) => p.id !== seat?.id && p.status !== 'CANCELLED');

  const headline =
    ride.status === 'REQUESTED'
      ? 'Finding a driver near you…'
      : ride.status === 'ACCEPTED'
        ? `Driver #${ride.driver_id} is on the way`
        : ride.status === 'ARRIVED'
          ? `Driver #${ride.driver_id} has arrived at pickup`
          : ride.status === 'AWAITING_HANDOVER'
            ? 'Arranging a handover driver…'
            : 'On the trip · Heading to destination';

  return (
    <>
      <Card className="border-teal-200 bg-white shadow-sm">
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <span>Ride #{ride.id}</span>
              <StatusBadge status={ride.status} />
              {ride.is_shared && (
                <Badge tone="teal">
                  <Users className="size-3" aria-hidden />
                  Shared · {ride.seats_total - ride.seats_free}/{ride.seats_total} seats
                </Badge>
              )}
            </span>
          }
          description={
            <span className="mt-1 inline-flex flex-wrap items-center gap-3">
              <span className="font-medium text-slate-700">{headline}</span>
              <LivePollIndicator
                dataUpdatedAt={rideQuery.dataUpdatedAt}
                isFetching={rideQuery.isFetching}
                onRefresh={() => void rideQuery.refetch()}
              />
            </span>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <SosButton rideId={ride.id} size="sm" />
              {canCancel && (
                <Button variant="secondary" size="sm" onClick={() => setCancelOpen(true)}>
                  <Ban className="size-3.5 text-rose-600" aria-hidden />
                  Cancel
                </Button>
              )}
            </div>
          }
        />

        <CardBody className="space-y-5">
          {rideQuery.isError && <ErrorAlert error={rideQuery.error} title="Polling update failed" />}

          {/* 5-step sequence indicator */}
          <div className="space-y-2">
            <div className="grid grid-cols-5 gap-1 text-center">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                const current = idx === currentIdx;
                return (
                  <div key={step.key} className="flex flex-col items-center">
                    <div
                      className={cn(
                        'flex size-7 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                        done ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-400',
                        current && 'ring-4 ring-teal-100',
                      )}
                    >
                      {done ? <CheckCircle2 className="size-4" aria-hidden /> : idx + 1}
                    </div>
                    <span
                      className={cn(
                        'mt-1.5 hidden text-[11px] sm:block',
                        done ? 'font-medium text-teal-900' : 'text-slate-400',
                      )}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-700 transition-all duration-300 motion-reduce:transition-none"
                style={{ width: `${Math.max(12, ((currentIdx + 1) / STEPS.length) * 100)}%` }}
              />
            </div>
          </div>

          {/* Live Route Map (R4 / R5) */}
          {(seat?.pickup || seat?.drop) &&
            (GOOGLE_MAPS_API_KEY ? (
              <MapsProvider>
                <RideMap pickup={seat?.pickup} dropoff={seat?.drop} className="h-56" />
              </MapsProvider>
            ) : (
              <DhakaMap pickup={seat?.pickup} dropoff={seat?.drop} className="h-56" />
            ))}

          {/* Pickup PIN card (R4) — strictly from backend's seat.pickup_pin */}
          {showPin && seat?.pickup_pin && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50/70 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-teal-700 text-white">
                  <KeyRound className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-teal-950">Your pickup PIN</p>
                  <p className="text-xs text-slate-600">
                    Tell it to the driver only once you&apos;re inside the vehicle.
                  </p>
                </div>
              </div>
              <span className="rounded-lg border border-teal-200 bg-white px-4 py-1.5 font-mono text-2xl font-bold tracking-[0.28em] text-teal-900 tabular-nums shadow-2xs">
                {seat.pickup_pin}
              </span>
            </div>
          )}

          {/* Route + Fare lock summary */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-teal-700" aria-hidden />
                <div className="min-w-0">
                  <span className="block text-xs font-medium text-slate-500 uppercase">Pickup</span>
                  <span className="block text-sm font-medium text-slate-900">{originText}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Compass className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden />
                <div className="min-w-0">
                  <span className="block text-xs font-medium text-slate-500 uppercase">Drop-off</span>
                  <span className="block text-sm font-medium text-slate-900">{destText}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="block text-xs font-medium text-slate-500 uppercase">Vehicle</span>
                <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Car className="size-4 text-teal-700" aria-hidden />
                  {ride.vehicle_type}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  {formatKm(seat?.distance_km)}
                </span>
                {ride.driver_id !== null && (
                  <span className="mt-1 block text-xs text-slate-600">
                    Driver #{ride.driver_id}
                    {ride.vehicle_id ? ` · Vehicle #${ride.vehicle_id}` : ''}
                  </span>
                )}
              </div>

              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5">
                <span className="block text-xs font-medium text-teal-900 uppercase">Locked fare</span>
                <span className="mt-1 block font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {formatTk(seat?.fare_bdt)}
                </span>
                <span className="block text-[11px] text-teal-800">
                  Cap {formatTk(seat?.ceiling_bdt)}
                </span>
              </div>
            </div>
          </div>

          {/* Co-riders privacy section (R5) */}
          {ride.is_shared && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  <Users className="size-3.5 text-teal-700" aria-hidden />
                  Sharing with ({coRiders.length} {coRiders.length === 1 ? 'co-rider' : 'co-riders'})
                </p>
                <span className="text-xs text-slate-500">
                  {ride.seats_free} {ride.seats_free === 1 ? 'seat' : 'seats'} free
                </span>
              </div>
              {coRiders.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {coRiders.map((p) => (
                    <div
                      key={p.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                    >
                      <span className="font-medium text-slate-900">Rider #{p.rider_id}</span>
                      <StatusBadge status={p.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  No co-riders joined yet. Your fare stays locked even if others join.
                </p>
              )}
              <p className="mt-2 text-[11px] text-slate-400">
                Co-riders see only seat status and rider ID, never phone numbers or drop-off addresses.
              </p>
            </div>
          )}

          {/* Safety strip (R5) */}
          <div className="flex items-center gap-2 rounded-lg border border-rose-200/70 bg-rose-50/40 px-3.5 py-2.5 text-xs text-slate-700">
            <ShieldAlert className="size-4 shrink-0 text-rose-600" aria-hidden />
            <span>
              Tap <strong>SOS</strong> at any time to email your live location to Bhorsha safety. In immediate danger,
              also call <strong>999</strong>.
            </span>
          </div>
        </CardBody>
      </Card>

      {/* Cancel Confirmation Dialog */}
      <Dialog
        open={cancelOpen}
        onClose={() => {
          setCancelOpen(false);
          cancelMutation.reset();
        }}
        title={`Cancel your seat on Ride #${ride.id}?`}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCancelOpen(false)}
              disabled={cancelMutation.isPending}
            >
              Keep ride
            </Button>
            <Button
              variant="danger"
              loading={cancelMutation.isPending}
              onClick={() =>
                cancelMutation.mutate(ride.id, {
                  onSuccess: () => setCancelOpen(false),
                })
              }
            >
              Confirm cancellation
            </Button>
          </>
        }
      >
        {cancelMutation.isError && <ErrorAlert error={cancelMutation.error} title="Could not cancel" />}
        <p className="text-sm text-slate-600">
          {ride.is_shared
            ? 'Your seat will be released back so another rider can take it. Co-riders are unaffected.'
            : 'If no driver has accepted yet, your request ends cleanly. Otherwise your seat is cancelled before pickup.'}
        </p>
      </Dialog>
    </>
  );
}
