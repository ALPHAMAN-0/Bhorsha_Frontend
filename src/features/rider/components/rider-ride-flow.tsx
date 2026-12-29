'use client';

import { Ban, CircleCheck, CircleX, Flag, MessageCircle, Siren, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink, buttonClass } from '@/components/ui/button';
import { DetailList } from '@/components/ui/card';
import { PageSkeleton } from '@/components/ui/feedback';
import { TextLink } from '@/components/ui/text-link';
import { useHydrated } from '@/components/ui/use-hydrated';
import { FloodWatch } from '@/features/flood/components/flood-watch';
import { useMapAreas } from '@/features/flood/hooks';
import { useSession } from '@/features/identity/hooks';
import { SeatPayment } from '@/features/ledger/components/pay-button';
import { CancelRideDialog } from '@/features/trips/components/cancel-ride-dialog';
import { DriverInvites } from '@/features/trips/components/driver-invites';
import { LivePollIndicator } from '@/features/trips/components/live-poll-indicator';
import { RateRide } from '@/features/trips/components/rate-person-form';
import { RideChat } from '@/features/trips/components/ride-chat';
import { ArrivedNotice, HandoverNotice, SearchNotice, ShareQuestion } from '@/features/trips/components/ride-notices';
import { paymentItems } from '@/features/trips/components/trip-receipt-card';
import { useRide } from '@/features/trips/hooks';
import {
  type Cancellation,
  DRIVEN_RIDE_STATUSES,
  driverName,
  endReason,
  isCutShort,
  isRideLiveForRider,
  isTripOverForRider,
  mySeat,
  type PassengerView,
  type RideView,
} from '@/features/trips/types';
import { useDriverLocation, useRideLive } from '@/features/trips/use-ride-live';
import { formatDateTime, formatKm, formatTk } from '@/lib/format';
import { distanceKm, type LatLng } from '@/lib/geo';
import { destinationOf, originOf, rideHeadline, ridePart, shortLabel } from '../logic';
import { useEndPlan } from '../trip-plan';
import { CoRiders, DriverRow, PinCard, RideScreen, RideSteps, TripFacts } from './ride-parts';

/**
 * R06 to R09, one ride from the search for a driver to the rating. The socket says when something has
 * changed; while it is down, the page asks every few seconds.
 */
export function RiderRideFlow({ rideId }: { rideId: number }) {
  const { data: user, isPending } = useSession();
  // The header reads the same session, and may have it before this part of the page is taken over.
  const isReady = useHydrated() && !isPending;
  // Watched while it is on. A ride from the history is over: it has nothing more to say.
  const [isOn, setIsOn] = useState(false);
  const { isLive } = useRideLive(isOn ? rideId : null);
  const rideQuery = useRide(rideId, isLive);
  const [cancellation, setCancellation] = useState<Cancellation | null>(null);

  const ride = isReady ? rideQuery.data : undefined;
  const seat = ride && mySeat(ride, user?.id);
  const on = Boolean(ride && isRideLiveForRider(ride, user?.id));
  if (on !== isOn) setIsOn(on);
  const isDriven = Boolean(on && ride && DRIVEN_RIDE_STATUSES.includes(ride.status));
  const driver = useDriverLocation(rideId, isDriven, isLive).data;
  const areas = useMapAreas(on ? seat?.pickup : null);
  useEndPlan(isDriven);

  if (!ride) {
    return isReady && rideQuery.isError ? (
      <div className="max-w-2xl space-y-4">
        <ErrorAlert error={rideQuery.error} title={`Ride #${rideId} did not load`} />
        <ButtonLink href="/rider/rides" variant="secondary">
          My rides
        </ButtonLink>
      </div>
    ) : (
      <PageSkeleton />
    );
  }

  if (isTripOverForRider(ride, user?.id)) {
    return (
      <RideScreen seat={seat}>
        <Arrived ride={ride} seat={seat} viewerId={user?.id} />
      </RideScreen>
    );
  }
  if (!on) {
    return (
      <RideScreen seat={seat}>
        <Ended ride={ride} seat={seat} cancellation={cancellation} />
      </RideScreen>
    );
  }
  return (
    <div className="space-y-5">
      {/* Another driver may take this rider along while nobody has accepted the ride. */}
      {ridePart(ride, seat) === 'SEARCH' && <DriverInvites />}
      <RideScreen seat={seat} driver={driver} areas={areas} onMap={seat?.status === 'PICKED_UP' && <SosOnMap rideId={ride.id} />}>
        <RideOn ride={ride} seat={seat} driver={driver} isDriven={isDriven} isLive={isLive} onCancelled={setCancellation} />
        <ErrorAlert error={rideQuery.error} title="The last update failed" />
        <LivePollIndicator dataUpdatedAt={rideQuery.dataUpdatedAt} isFetching={rideQuery.isFetching} onRefresh={() => void rideQuery.refetch()} />
      </RideScreen>
    </div>
  );
}

function SosOnMap({ rideId }: { rideId: number }) {
  return (
    <Link href={`/rider/sos?rideId=${rideId}`} className={buttonClass('danger', 'lg', 'absolute right-4 bottom-10 z-[1000] shadow-float lg:bottom-8')}>
      <Siren className="size-6" aria-hidden /> SOS
    </Link>
  );
}

/** R06 the search, R07 the driver is coming, R08 the trip. */
function RideOn({
  ride,
  seat,
  driver,
  isDriven,
  isLive,
  onCancelled,
}: {
  ride: RideView;
  seat: PassengerView | undefined;
  driver: LatLng | null | undefined;
  isDriven: boolean;
  isLive: boolean;
  onCancelled: (cancellation: Cancellation | null) => void;
}) {
  const [cancelling, setCancelling] = useState(false);
  const part = ridePart(ride, seat);
  // Before the pickup. After it the trip ends with the drop-off, or with an SOS.
  const canCancel = seat?.status === 'CONFIRMED';

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-ink">{rideHeadline(ride, seat)}</h1>
          <p className="mt-0.5 text-note text-muted">{nextLine(ride, seat, driver)}</p>
        </div>
        <p className="shrink-0 text-xl font-bold text-ink tabular-nums">{formatTk(seat?.fare_bdt)}</p>
      </div>
      <RideSteps part={part} />

      {part === 'SEARCH' && <SearchNotice ride={ride} />}
      {part === 'HERE' && seat && <ArrivedNotice seat={seat} />}
      {part === 'HANDOVER' && <HandoverNotice rideId={ride.id} />}
      {isDriven && ride.vehicle_type !== 'BIKE' && <ShareQuestion ride={ride} isLive={isLive} />}
      {isDriven && canCancel && seat.pickup_pin && <PinCard pin={seat.pickup_pin} />}
      {isDriven && <DriverRow ride={ride} />}

      {part === 'SEARCH' ? (
        <p className="text-note text-muted">
          Someone may already drive your way. <TextLink href="/rider/going-your-way">See shared rides</TextLink>
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {isDriven && (
            <a href="#messages" className={buttonClass('soft')}>
              <MessageCircle className="size-4.5" aria-hidden /> Message
            </a>
          )}
          <Link href={`/rider/sos?rideId=${ride.id}`} className={buttonClass('soft')}>
            <Siren className="size-4.5" aria-hidden /> SOS
          </Link>
          <Link href={`/report-problem?ride=${ride.id}`} className={buttonClass('soft')}>
            <Flag className="size-4.5" aria-hidden /> Problem
          </Link>
          {canCancel && (
            <Button variant="soft" onClick={() => setCancelling(true)}>
              <Ban className="size-4.5" aria-hidden /> Cancel
            </Button>
          )}
        </div>
      )}

      {isDriven && (
        <div id="messages" className="scroll-mt-24">
          <RideChat rideId={ride.id} driver={driverName(ride)} isLive={isLive} />
        </div>
      )}
      {seat && <SeatPayment rideId={ride.id} seatId={seat.id} fareTk={seat.fare_bdt} />}
      <TripFacts ride={ride} seat={seat} />
      {ride.is_shared && <CoRiders ride={ride} seat={seat} />}
      <FloodWatch near={driver ?? seat?.pickup} />

      {part === 'SEARCH' && canCancel && (
        <Button variant="secondary" size="lg" className="w-full" onClick={() => setCancelling(true)}>
          Cancel this request
        </Button>
      )}
      <p className="text-note text-muted">
        SOS tells our safety team and your emergency contact where you are. In danger, call{' '}
        <a href="tel:999" className="font-semibold text-danger underline underline-offset-2">
          999
        </a>{' '}
        first.
      </p>
      <CancelRideDialog
        rideId={ride.id}
        open={cancelling}
        onClose={() => setCancelling(false)}
        onCancelled={(cancelled) => {
          onCancelled(cancelled.cancellation ?? null);
          setCancelling(false);
        }}
      />
    </>
  );
}

/** What the rider does next. The distance is from the driver's last position, in a straight line: no invented minutes. */
function nextLine(ride: RideView, seat: PassengerView | undefined, driver: LatLng | null | undefined): string {
  switch (ridePart(ride, seat)) {
    case 'SEARCH':
      return `${shortLabel(originOf(seat))} to ${shortLabel(destinationOf(seat))}`;
    case 'COMING':
      return `Meet at ${originOf(seat)}${driver && seat?.pickup ? ` · about ${formatKm(distanceKm(driver, seat.pickup))} away` : ''}`;
    case 'HERE':
      return `Meet at ${originOf(seat)}`;
    case 'TRIP':
      return driver && seat?.drop ? `About ${formatKm(distanceKm(driver, seat.drop))} away in a straight line` : `To ${destinationOf(seat)}`;
    case 'HANDOVER':
      return 'You pay the same fare.';
  }
}

/** Minutes in the vehicle. On a shared ride the API says only when the first rider got in, so there is no number then. */
function tripMinutes(ride: RideView, seat: PassengerView | undefined): number | null {
  const end = seat?.dropped_at ?? ride.completed_at;
  if (ride.is_shared || !ride.started_at || !end) return null;
  return Math.max(1, Math.round((Date.parse(end) - Date.parse(ride.started_at)) / 60_000));
}

/** Why the price is what it is. Only a solo ride costs exactly what it did at the booking. */
function priceNote(ride: RideView, seat: PassengerView | undefined): string {
  const fare = formatTk(seat?.fare_bdt);
  if (isCutShort(ride, seat)) return `Your fare: ${fare}, only for the part you rode.`;
  return ride.is_shared ? `Your fare: ${fare}. Not more than the price you saw when you booked.` : `The price you saw when you booked: ${fare}.`;
}

/** R09: what to pay, and how it was. Also after a breakdown, when nobody came to finish the trip. */
function Arrived({ ride, seat, viewerId }: { ride: RideView; seat: PassengerView | undefined; viewerId: number | undefined }) {
  const minutes = tripMinutes(ride, seat);
  const cash = seat?.payment ? seat.payment.cash_bdt : seat?.fare_bdt;
  return (
    <>
      {isCutShort(ride, seat) ? (
        <div className="text-center">
          <TriangleAlert className="mx-auto size-14 text-warn" aria-hidden />
          <h1 className="mt-3 text-2xl font-bold text-ink">Your trip ended early</h1>
          <p className="mt-1 text-note text-muted">The vehicle broke down and no other driver was free.</p>
        </div>
      ) : (
        <div className="text-center">
          <CircleCheck className="mx-auto size-14 text-good" aria-hidden />
          <h1 className="mt-3 text-2xl font-bold text-ink">You have arrived</h1>
          <p className="mt-1 text-note text-muted">
            {[destinationOf(seat), minutes !== null && `${minutes} min`, formatKm(seat?.distance_km)].filter(Boolean).join(' · ')}
          </p>
        </div>
      )}

      <section aria-label="Payment" className="rounded-2xl bg-brand-pale p-5">
        <p className="text-sm font-semibold text-brand-dark">{cash === 0 ? 'Nothing to pay in cash' : 'Pay the driver in cash'}</p>
        <p className="mt-1 text-figure font-bold text-ink tabular-nums">{formatTk(cash)}</p>
        <p className="mt-1 text-note text-brand-dark">{priceNote(ride, seat)}</p>
        {seat?.payment && seat.payment.cash_bdt !== seat.fare_bdt && (
          <div className="mt-4 border-t border-brand-tint pt-4">
            <DetailList items={paymentItems(seat.payment)} />
          </div>
        )}
      </section>

      <RateRide ride={ride} viewerId={viewerId} />

      <details>
        <summary className="cursor-pointer text-sm font-semibold text-brand">Receipt of ride #{ride.id}</summary>
        <div className="mt-3 space-y-3">
          <TripFacts ride={ride} seat={seat} />
          <DetailList
            items={[
              { label: 'Driver', value: ride.driver_id === null ? '—' : [driverName(ride), ride.vehicle_reg_no].filter(Boolean).join(' · ') },
              { label: 'Started', value: formatDateTime(ride.started_at ?? ride.created_at) },
              { label: isCutShort(ride, seat) ? 'Ended' : 'Arrived', value: formatDateTime(seat?.dropped_at ?? ride.completed_at) },
            ]}
          />
        </div>
      </details>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
        <ButtonLink href="/rider" size="lg">
          Book another ride
        </ButtonLink>
        <ButtonLink href={`/report-problem?ride=${ride.id}`} size="lg" variant="secondary">
          <Flag className="size-4.5" aria-hidden /> Report a problem
        </ButtonLink>
      </div>
    </>
  );
}

/** Cancelled, or the rider did not come. */
function Ended({ ride, seat, cancellation }: { ride: RideView; seat: PassengerView | undefined; cancellation: Cancellation | null }) {
  const isNoShow = seat?.status === 'NO_SHOW';
  const joinedAnother = ride.cancel_reason === 'JOINED_ANOTHER_RIDE';
  return (
    <>
      <div className="text-center">
        <CircleX className="mx-auto size-14 text-faint" aria-hidden />
        <h1 className="mt-3 text-2xl font-bold text-ink">
          {isNoShow ? 'You did not come' : ride.status === 'CANCELLED' ? 'This ride was cancelled' : 'Your seat was cancelled'}
        </h1>
        <p className="mt-1 text-note text-muted">
          Ride #{ride.id}
          {ride.cancelled_at && ` · ${formatDateTime(ride.cancelled_at)}`}
        </p>
      </div>
      <Alert tone={cancellation?.fee_charged || isNoShow ? 'warning' : 'info'}>
        {cancellation?.message ?? endReason(ride, seat)}
      </Alert>
      <TripFacts ride={ride} seat={seat} />
      <ButtonLink href="/rider" size="lg" className="w-full">
        {joinedAnother ? 'Open your other ride' : 'Book a new ride'}
      </ButtonLink>
    </>
  );
}
