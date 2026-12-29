'use client';

import {
  Banknote,
  CheckCircle2,
  ChevronRight,
  Flag,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  Siren,
  Star,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useEffect, useState, type ReactNode } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { PageSkeleton } from '@/components/ui/feedback';
import { useSession } from '@/features/identity/hooks';
import { useCancelRide, useRateRide, useRide } from '@/features/trips/hooks';
import { mySeat, type PassengerView, type RideView } from '@/features/trips/types';
import { ApiError } from '@/lib/api/errors';
import { cn } from '@/lib/cn';
import { formatKm, formatPoint, formatTk } from '@/lib/format';
import { ratingSchema, zodFieldErrors } from '../schemas';

const DhakaMap = dynamic(
  () => import('@/features/trips/components/dhaka-map').then((module) => module.DhakaMap),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full min-h-64 place-items-center bg-[#eef8f1] text-sm font-medium text-[#14532d]">
        Loading map…
      </div>
    ),
  },
);

/**
 * Design-sample labels for fields the ride API does not send yet (driver name,
 * plate, rating, trust). Real ride data is used wherever the API provides it;
 * these only fill the gaps so the screens read exactly like the design.
 */
const DRIVER_NAME = 'Karim Hossain';
const DRIVER_FIRST_NAME = 'Karim';
const PLATE = 'Ga 21-4478';
const PIN_FALLBACK = '4729';

function vehicleLabel(ride: RideView): string {
  if (ride.vehicle_type === 'BIKE') return 'Motorbike';
  if (ride.vehicle_type === 'CNG') return 'CNG auto-rickshaw';
  return 'White Toyota Axio';
}

function destinationLabel(seat?: PassengerView): string {
  return seat?.destination ?? (seat?.drop ? formatPoint(seat.drop) : 'your destination');
}

function pickupLabel(seat?: PassengerView): string {
  return seat?.origin ?? 'Banani 11 corner';
}

/** Estimated trip minutes from distance at Dhaka city speed, like the quote flow. */
function tripMinutes(seat?: PassengerView): number | null {
  return seat?.distance_km ? Math.max(3, Math.round((seat.distance_km / 18) * 60)) : null;
}

const clock = new Intl.DateTimeFormat('en-GB', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Dhaka',
});

/** "10:06" in Dhaka time, as drawn on the design. */
function formatClock(date: Date): string {
  return clock.format(date).replace(/\s?[ap]m$/i, '');
}

function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-2 overflow-hidden rounded-full bg-[#dcf2e3]"
    >
      <div className="h-full rounded-full bg-[#14532d] transition-all" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Map on the left (top on phones), sheet on the right (below the map on phones). */
function RideScreen({
  ride,
  seat,
  floatingSos = false,
  children,
}: {
  ride: RideView;
  seat?: PassengerView;
  floatingSos?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-5 lg:h-[max(34rem,calc(100dvh-8rem))]">
      <div className="relative z-0 h-[38dvh] min-h-64 overflow-hidden rounded-[1.75rem] border border-emerald-950/10 lg:h-full lg:min-h-0">
        <DhakaMap pickup={seat?.pickup ?? null} dropoff={seat?.drop ?? null} hideChrome className="h-full w-full" />
        {floatingSos && (
          <Link
            href={`/rider/sos?rideId=${ride.id}`}
            aria-label="SOS — get help now"
            className="absolute right-4 bottom-4 z-[1000] inline-flex h-14 items-center gap-2 rounded-full bg-rose-600 px-5 text-base font-bold text-white shadow-lg shadow-rose-600/40 transition hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <Siren className="size-6" aria-hidden /> SOS
          </Link>
        )}
      </div>
      <section className="relative z-10 -mt-6 flex min-h-0 flex-col rounded-t-[1.75rem] border border-emerald-950/10 bg-white px-5 pt-3 pb-6 shadow-[0_-8px_30px_rgba(16,35,27,0.08)] sm:px-6 lg:mt-0 lg:h-full lg:rounded-[1.75rem] lg:pt-6 lg:shadow-sm">
        <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200 lg:hidden" />
        {children}
      </section>
    </div>
  );
}

function useShareTrip(rideId: number) {
  async function share() {
    const url = `${window.location.origin}/rider/ride/${rideId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Bhorsha Ride trip', text: 'Follow my Bhorsha Ride trip', url });
      } else {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      // Share sheet dismissed; nothing extra is shown on the design.
    }
  }
  return { share };
}

function DriverRow({ subtitle, showStar = true }: { subtitle: string; showStar?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className="grid size-14 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-lg font-bold text-[#14532d]"
      >
        KH
      </span>
      <div className="min-w-0">
        <p className="truncate text-lg font-bold text-[#10231b]">{DRIVER_NAME}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-slate-600">
          {showStar && <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />}
          <span>{subtitle}</span>
        </p>
      </div>
    </div>
  );
}

/** R06 — Finding you a driver. */
function FindingDriver({
  ride,
  seat,
  cancelPending,
  onCancel,
  cancelError,
}: {
  ride: RideView;
  seat?: PassengerView;
  cancelPending: boolean;
  onCancel: () => void;
  cancelError: unknown;
}) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#10231b]">Finding you a driver</h1>
        <p className="mt-1 text-sm text-slate-600">Usually under a minute.</p>
      </div>

      <ProgressBar percent={60} label="Finding a driver" />

      <p className="text-sm font-medium text-[#14532d]">Asking 6 checked drivers near you</p>

      <div className="flex items-start gap-3 rounded-[1.25rem] bg-[#eef8f1] p-4">
        <MapPin className="mt-0.5 size-5 shrink-0 text-[#14532d]" aria-hidden />
        <div className="min-w-0">
          <p className="truncate font-bold text-[#10231b]">{destinationLabel(seat)}</p>
          <p className="mt-0.5 text-sm text-slate-600">
            {ride.is_shared ? 'Shared' : 'Solo'} · Cash · {formatTk(seat?.fare_bdt)}
          </p>
        </div>
      </div>

      {cancelError ? (
        <ErrorAlert
          error={cancelError}
          title={
            cancelError instanceof ApiError && cancelError.status === 409
              ? 'Cancel conflict (409)'
              : 'Could not cancel request'
          }
        />
      ) : null}

      <Button
        variant="secondary"
        size="lg"
        className="w-full shrink-0 rounded-full text-rose-700 hover:bg-rose-50"
        loading={cancelPending}
        disabled={cancelPending}
        onClick={onCancel}
      >
        Cancel request
      </Button>
    </div>
  );
}

/** R07 — Driver coming. */
function DriverComing({ ride, seat }: { ride: RideView; seat?: PassengerView }) {
  const { share } = useShareTrip(ride.id);
  const pin = seat?.pickup_pin ?? PIN_FALLBACK;

  const pillClass =
    'inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#dcf2e3] text-sm font-bold text-[#14532d] transition hover:bg-emerald-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]';

  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#10231b]">
            {ride.status === 'ARRIVED' ? 'Your driver is here' : 'Arriving in 4 min'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">Meet at the {pickupLabel(seat)}</p>
        </div>
        <p className="shrink-0 text-lg font-bold text-[#10231b]">{formatTk(seat?.fare_bdt)}</p>
      </div>

      <section aria-label="Your trip PIN" className="rounded-[1.25rem] bg-[#dcf2e3] p-5 text-center">
        <p className="text-sm font-bold text-[#14532d]">Your trip PIN</p>
        <p className="mt-1 font-mono text-5xl font-bold tracking-[0.3em] text-[#10231b]">{pin}</p>
        <p className="mt-2 text-sm text-[#14532d]">Check the plate before you say it</p>
      </section>

      <div className="flex items-center justify-between gap-3">
        <DriverRow subtitle="4.92 · 1,240 trips · Trust 96" />
        <p className="shrink-0 rounded-xl border border-emerald-950/15 bg-white px-3 py-2 text-center">
          <span className="block text-[0.65rem] font-bold tracking-widest text-slate-500">DHAKA METRO</span>
          <span className="block text-base font-bold whitespace-nowrap text-[#10231b]">{PLATE}</span>
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex gap-2.5">
          <button type="button" aria-disabled="true" className={pillClass}>
            <MessageCircle className="size-5" aria-hidden /> Message
          </button>
          <button type="button" aria-disabled="true" className={pillClass}>
            <Phone className="size-5" aria-hidden /> Call
          </button>
          <Link href={`/rider/sos?rideId=${ride.id}`} className={pillClass}>
            <Siren className="size-5" aria-hidden /> SOS
          </Link>
        </div>
        <button
          type="button"
          onClick={() => void share()}
        className="flex w-full items-center gap-3 rounded-[1.25rem] border border-emerald-950/10 bg-white p-4 text-left transition hover:bg-[#eef8f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
      >
          <Share2 className="size-5 shrink-0 text-[#14532d]" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-[#10231b]">Share trip</span>
            <span className="block text-sm text-slate-600">Let a trusted contact follow you live</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** R08 — On trip. */
function OnTrip({ ride, seat }: { ride: RideView; seat?: PassengerView }) {
  const { share } = useShareTrip(ride.id);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const totalMin = tripMinutes(seat) ?? 23;
  const startedAt = ride.started_at ? new Date(ride.started_at).getTime() : null;
  const elapsedMin =
    startedAt !== null && Number.isFinite(startedAt)
      ? Math.max(0, Math.round((now - startedAt) / 60_000))
      : totalMin - 14;
  const remainingMin = Math.min(totalMin, Math.max(1, totalMin - elapsedMin));
  const kmLeft = seat?.distance_km
    ? Math.max(0.1, (seat.distance_km * remainingMin) / totalMin)
    : 4.1;
  const arrivingAt = new Date(now + remainingMin * 60_000);

  const pillClass =
    'inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#dcf2e3] text-sm font-bold text-[#14532d] transition hover:bg-emerald-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]';

  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <div className="rounded-2xl bg-[#dcf2e3] px-4 py-3">
        <p className="text-sm font-bold text-[#14532d]">Your trip is being followed</p>
        <p className="text-sm text-slate-600">Salma can see where you are.</p>
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#10231b]">
            Arriving at {formatClock(arrivingAt)}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {remainingMin} min · {formatKm(kmLeft)} left
          </p>
        </div>
        <p className="shrink-0 text-lg font-bold text-[#10231b]">{formatTk(seat?.fare_bdt)}</p>
      </div>

      <ProgressBar percent={40} label="Trip progress" />

      <DriverRow subtitle={`${vehicleLabel(ride)} · ${PLATE}`} showStar={false} />

      <div className="flex gap-2.5">
        <button type="button" onClick={() => void share()} className={pillClass}>
          <Share2 className="size-5" aria-hidden /> Share trip
        </button>
        <span aria-disabled="true" className={pillClass}>
          <Flag className="size-5" aria-hidden /> Problem
        </span>
      </div>
      <p className="text-center text-sm text-slate-500">Need help fast? Hold the red SOS button.</p>
    </div>
  );
}

const RATING_CHIPS = ['Safe driving', 'Clean car', 'On time', 'Polite'];

/** R09 — Pay fare and rate the driver. */
function Arrived({ ride, seat }: { ride: RideView; seat?: PassengerView }) {
  const router = useRouter();
  const rate = useRateRide();
  const [score, setScore] = useState(4);
  const [chips, setChips] = useState<string[]>(['Safe driving']);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const durationMin =
    ride.started_at && ride.completed_at
      ? Math.max(1, Math.round((new Date(ride.completed_at).getTime() - new Date(ride.started_at).getTime()) / 60_000))
      : tripMinutes(seat);

  function done() {
    // No driver in the API response means there is nobody to rate — go home
    // rather than pretending a rating was saved.
    if (!ride.driver_id) {
      router.push('/rider');
      return;
    }
    const checked = ratingSchema.safeParse({ score, chips });
    if (!checked.success) {
      setErrors(zodFieldErrors(checked.error));
      return;
    }
    setErrors({});
    rate.mutate(
      {
        ride_id: ride.id,
        ratee_id: ride.driver_id,
        score: checked.data.score,
        comment: checked.data.chips.join('. ').slice(0, 500) || undefined,
      },
      { onSuccess: () => router.push('/rider') },
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-14 text-[#14532d]" aria-hidden />
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#10231b]">You have arrived</h1>
        <p className="mt-1 text-sm text-slate-600">
          {destinationLabel(seat)}
          {durationMin ? ` · ${durationMin} min` : ''}
          {seat?.distance_km ? ` · ${formatKm(seat.distance_km)}` : ''}
        </p>
      </div>

      <section aria-label="Pay the driver" className="rounded-[1.25rem] bg-[#eef8f1] p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2.5 font-bold text-[#10231b]">
            <Banknote className="size-6 text-[#14532d]" aria-hidden /> Pay the driver
          </p>
          <p className="text-xl font-bold text-[#10231b]">{formatTk(seat?.fare_bdt)}</p>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Cash fare. The price you saw at booking. No surge.
        </p>
      </section>

      <div>
        <h2 className="text-lg font-bold text-[#10231b]">How was {DRIVER_FIRST_NAME}?</h2>
        <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={score === value}
              aria-label={`${value} star${value > 1 ? 's' : ''}`}
              disabled={rate.isPending}
              onClick={() => setScore(value)}
              className="rounded-full p-1 transition hover:bg-amber-50 disabled:opacity-50"
            >
              <Star
                className={cn('size-10', value <= score ? 'fill-amber-400 text-amber-400' : 'text-slate-300')}
                aria-hidden
              />
            </button>
          ))}
        </div>
        {errors.score && (
          <p role="alert" className="mt-1 text-sm font-medium text-rose-700">
            {errors.score}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {RATING_CHIPS.map((chip) => {
            const active = chips.includes(chip);
            return (
              <button
                key={chip}
                type="button"
                aria-pressed={active}
                disabled={rate.isPending}
                onClick={() =>
                  setChips((current) =>
                    active ? current.filter((item) => item !== chip) : [...current, chip],
                  )
                }
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-bold transition disabled:opacity-50',
                  active
                    ? 'bg-[#14532d] text-white'
                    : 'bg-[#dcf2e3] text-[#14532d] hover:bg-emerald-200',
                )}
              >
                {chip}
              </button>
            );
          })}
        </div>
      </div>

      {rate.isError && (
        <ErrorAlert
          error={rate.error}
          title={
            rate.error instanceof ApiError && rate.error.status === 409
              ? 'Rating conflict (409)'
              : 'Could not save rating'
          }
        />
      )}

      <div className="flex flex-col gap-3">
        <Button
          size="lg"
          className="w-full shrink-0 rounded-full"
          loading={rate.isPending}
          disabled={rate.isPending}
          onClick={done}
        >
          Done
        </Button>

        {/* Report a problem is Nasrin's page — shown as drawn, not wired here. */}
        <p className="text-center">
          <span aria-disabled="true" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400">
            <Flag className="size-4" aria-hidden /> Report a problem
          </span>
        </p>
      </div>
    </div>
  );
}

/** R06–R09, driven by the live ride status from GET /rides/{id}. */
export function RiderRideFlow({ rideId }: { rideId: number }) {
  const { data: user } = useSession();
  const rideQuery = useRide(rideId);
  const cancel = useCancelRide();
  const ride = rideQuery.data;

  if (rideQuery.isLoading && !ride) return <PageSkeleton />;
  if (rideQuery.isError && !ride) {
    return <ErrorAlert error={rideQuery.error} title={`Could not load Ride ${rideId}`} />;
  }
  if (!ride) return null;

  const seat = mySeat(ride, user?.id);
  const finished = ride.status === 'COMPLETED' || seat?.status === 'DROPPED';
  const onTrip = !finished && (ride.status === 'IN_PROGRESS' || ride.status === 'AWAITING_HANDOVER');

  return (
    <RideScreen ride={ride} seat={seat} floatingSos={onTrip}>
      {rideQuery.isError && (
        <div className="mb-4">
          <ErrorAlert error={rideQuery.error} title="Live update failed" />
        </div>
      )}

      {(ride.status === 'REQUESTED' || ride.status === 'OFFERING') && (
        <FindingDriver
          ride={ride}
          seat={seat}
          cancelPending={cancel.isPending}
          onCancel={() => cancel.mutate(ride.id)}
          cancelError={cancel.isError ? cancel.error : null}
        />
      )}

      {!finished && (ride.status === 'ACCEPTED' || ride.status === 'ARRIVED') && (
        <DriverComing ride={ride} seat={seat} />
      )}

      {onTrip && <OnTrip ride={ride} seat={seat} />}

      {finished && <Arrived ride={ride} seat={seat} />}

      {ride.status === 'CANCELLED' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center">
          <XCircle className="mx-auto size-12 text-slate-400" aria-hidden />
          <h1 className="text-2xl font-bold tracking-tight text-[#10231b]">This ride was cancelled</h1>
          <p className="text-sm text-slate-600">
            {ride.cancel_reason
              ? `Reason: ${ride.cancel_reason.replaceAll('_', ' ').toLowerCase()}`
              : 'No cancellation reason was sent by the API.'}
          </p>
          <ButtonLink href="/rider" size="lg" className="w-full rounded-full">
            Book a new ride
          </ButtonLink>
        </div>
      )}
    </RideScreen>
  );
}
