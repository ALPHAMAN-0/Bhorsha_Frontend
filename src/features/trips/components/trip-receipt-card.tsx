'use client';

import { CheckCircle2, Flag, ShieldCheck, Star, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Field, Textarea } from '@/components/ui/field';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { useMyPayments } from '@/features/ledger/hooks';
import { cn } from '@/lib/cn';
import { formatDateTime, formatKm, formatPoint, formatTk } from '@/lib/format';
import { useRateRide } from '../hooks';
import { driverName, mySeat, riderName, type RideView } from '../types';

function RatePersonForm({
  rideId,
  rateeId,
  label,
  subtitle,
}: {
  rideId: number;
  rateeId: number;
  label: string;
  subtitle?: string;
}) {
  const rateMutation = useRateRide();
  const [score, setScore] = useState(5);
  const [hovered, setHovered] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [rated, setRated] = useState(false);

  const activeStars = hovered ?? score;

  if (rated || rateMutation.isSuccess) {
    return (
      <Alert tone="success" title={`Rated ${label} (${score} ★)`}>
        Your rating has been saved privately to Bhorsha.
      </Alert>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-1" role="group" aria-label={`Rate ${label}`}>
          {[1, 2, 3, 4, 5].map((value) => {
            const filled = value <= activeStars;
            return (
              <button
                key={value}
                type="button"
                aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                aria-pressed={score === value}
                onMouseEnter={() => setHovered(value)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => setScore(value)}
                className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                <Star
                  className={cn(
                    'size-6 transition-colors',
                    filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300',
                  )}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>
      </div>

      {rateMutation.isError && <ErrorAlert error={rateMutation.error} title="Could not save rating" />}

      <Field label="Comment (optional)" hint={`${comment.length}/500`}>
        <Textarea
          rows={2}
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Safe driving, punctual pickup, clean car..."
          disabled={rateMutation.isPending}
        />
      </Field>

      <div className="flex justify-end">
        <Button
          variant="primary"
          size="sm"
          loading={rateMutation.isPending}
          onClick={() =>
            rateMutation.mutate(
              {
                ride_id: rideId,
                ratee_id: rateeId,
                score,
                comment: comment.trim() || undefined,
              },
              { onSuccess: () => setRated(true) },
            )
          }
        >
          Submit {score}-star rating
        </Button>
      </div>
    </div>
  );
}

/** "bKash" or "Cash", or null when the payment list does not reach back to this ride. */
function usePaidWith(seatId: number | undefined): string | null {
  const payments = useMyPayments(1, 20).data;
  if (!payments || seatId === undefined) return null;
  const mine = payments.items.filter((payment) => payment.ridePassengerId === seatId);
  if (mine.some((payment) => payment.status === 'SUCCEEDED')) return 'bKash';
  if (mine.some((payment) => payment.status === 'REFUNDED')) return 'bKash, refunded';
  return payments.meta.total <= payments.items.length ? 'Cash to the driver' : null;
}

/**
 * R8 · Receipt. Shows locked fare vs BRTA ceiling, trip metadata, rating
 * forms for the driver and any co-riders, and a link to report an issue.
 */
export function TripReceiptCard({
  ride,
  viewerId,
  onBookAnother,
}: {
  ride: RideView;
  viewerId?: number;
  onBookAnother?: () => void;
}) {
  const seat = mySeat(ride, viewerId);
  const paidWith = usePaidWith(seat?.id);
  const coRiders = ride.passengers.filter(
    (p) =>
      p.rider_id !== (viewerId ?? seat?.rider_id) &&
      (p.status === 'PICKED_UP' || p.status === 'DROPPED'),
  );

  const originText = seat?.origin ?? (seat?.pickup ? formatPoint(seat.pickup) : 'Pickup');
  const destText = seat?.destination ?? (seat?.drop ? formatPoint(seat.drop) : 'Drop-off');

  return (
    <Card className="border-emerald-200 bg-white shadow-sm">
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <CheckCircle2 className="size-5 text-emerald-600" aria-hidden />
            <span>Trip receipt · Ride #{ride.id}</span>
            <StatusBadge status={ride.status} />
            {ride.is_shared && (
              <Badge tone="teal">
                <Users className="size-3" aria-hidden />
                Shared
              </Badge>
            )}
          </span>
        }
        description={
          ride.completed_at
            ? `Arrived ${formatDateTime(ride.completed_at)} · ${originText} → ${destText}`
            : `${originText} → ${destText}`
        }
        actions={
          onBookAnother && (
            <Button variant="primary" size="sm" onClick={onBookAnother}>
              Book another ride
            </Button>
          )
        }
      />

      <CardBody className="space-y-6">
        {/* Fare Breakdown (R8) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                Fare locked at booking
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {formatTk(seat?.fare_bdt)}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                BRTA legal ceiling
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-slate-800 tabular-nums">
                {formatTk(seat?.ceiling_bdt)}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-teal-800">
                <ShieldCheck className="size-3.5 text-teal-700" aria-hidden />
                Never above ceiling
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-slate-200 pt-3">
            <DetailList
              items={[
                { label: 'Route', value: `${originText} → ${destText}` },
                {
                  label: 'Vehicle & Distance',
                  value: `${VEHICLE_LABEL[ride.vehicle_type]} · ${formatKm(seat?.distance_km)}`,
                },
                {
                  label: 'Driver',
                  value: ride.driver_id ? [driverName(ride), ride.vehicle_reg_no].filter(Boolean).join(' · ') : '—',
                },
                { label: 'Started', value: formatDateTime(ride.started_at ?? ride.created_at) },
                ...(paidWith ? [{ label: 'Paid with', value: paidWith }] : []),
              ]}
            />
          </div>
        </div>

        {/* Ratings section (Driver + optional Co-riders) */}
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">How was your ride?</h3>
            <p className="text-xs text-slate-500">
              Ratings are private to Bhorsha and help keep riders and drivers accountable.
            </p>
          </div>

          {ride.driver_id !== null && (
            <RatePersonForm
              rideId={ride.id}
              rateeId={ride.driver_id}
              label={driverName(ride)}
              subtitle={`Your driver · ${VEHICLE_LABEL[ride.vehicle_type]}`}
            />
          )}

          {coRiders.map((coRider) => (
            <RatePersonForm
              key={coRider.id}
              rideId={ride.id}
              rateeId={coRider.rider_id}
              label={riderName(coRider)}
              subtitle={`${coRider.seats} ${coRider.seats === 1 ? 'seat' : 'seats'} · Shared ride`}
            />
          ))}
        </div>

        {/* Report a problem link (R8) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
          <div className="flex items-center gap-2 text-slate-600">
            <Flag className="size-4 text-slate-500" aria-hidden />
            <span>Overcharge, safety concern or conduct issue? A person reviews every case.</span>
          </div>
          <Link
            href={`/account/cases?ride=${ride.id}`}
            className="font-medium text-teal-800 underline-offset-2 hover:underline"
          >
            Report a problem
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}
