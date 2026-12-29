'use client';

import { CheckCircle2, Flag, ShieldCheck, Users } from 'lucide-react';
import Link from 'next/link';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { formatDateTime, formatKm, formatPoint, formatTk } from '@/lib/format';
import { driverName, fareLabel, mySeat, type RideView, type SeatPayment } from '../types';
import { RateRide } from './rate-person-form';

/** How the fare was paid: the cash always, the rest only when there was any. */
export function paymentItems(payment: SeatPayment) {
  return [
    { label: 'Cash to the driver', value: <strong>{formatTk(payment.cash_bdt)}</strong> },
    ...[
      { label: 'Paid with bKash', amount: payment.bkash_bdt },
      { label: 'Ride credit used', amount: payment.credit_used_bdt },
      { label: 'Earlier cancellation fee (in the cash)', amount: payment.fees_bdt },
    ]
      .filter(({ amount }) => amount > 0)
      .map(({ label, amount }) => ({ label, value: formatTk(amount) })),
  ];
}

/**
 * R8 · Receipt. Shows locked fare vs BRTA ceiling, how it was paid, trip metadata, rating
 * forms for the driver and any co-riders, and a link to report an issue.
 */
export function TripReceiptCard({ ride, viewerId }: { ride: RideView; viewerId?: number }) {
  const seat = mySeat(ride, viewerId);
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
      />

      <CardBody className="space-y-6">
        {/* Fare Breakdown (R8) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                {fareLabel(ride, seat)}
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
                ...(seat?.payment ? paymentItems(seat.payment) : []),
              ]}
            />
          </div>
        </div>

        {/* Ratings section (Driver + optional Co-riders) */}
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">How was your ride?</h3>
            <p className="text-xs text-slate-500">
              Ratings are private to Bhorsha Ride and help keep riders and drivers accountable.
            </p>
          </div>

          <RateRide ride={ride} viewerId={viewerId} />
        </div>

        {/* Report a problem link (R8) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
          <div className="flex items-center gap-2 text-slate-600">
            <Flag className="size-4 text-slate-500" aria-hidden />
            <span>Overcharge, safety concern or conduct issue? A person reviews every case.</span>
          </div>
          <Link
            href={`/report-problem?ride=${ride.id}`}
            className="font-medium text-teal-800 underline-offset-2 hover:underline"
          >
            Report a problem
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}
