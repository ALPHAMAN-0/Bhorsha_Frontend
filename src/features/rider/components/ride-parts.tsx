'use client';

import { CarTaxiFront, Star, Users } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { DetailList } from '@/components/ui/card';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { MapsProvider } from '@/features/geo/components/maps-provider';
import { RideMap } from '@/features/geo/components/ride-map';
import { GOOGLE_MAPS_API_KEY } from '@/features/geo/config';
import { DhakaMap, type MapArea } from '@/features/trips/components/dhaka-map';
import { driverName, fareLabel, type PassengerView, riderName, type RideView } from '@/features/trips/types';
import { cn } from '@/lib/cn';
import { formatKm, formatTk } from '@/lib/format';
import type { LatLng } from '@/lib/geo';
import { destinationOf, originOf, type RidePart } from '../logic';

/** The map of a ride, and a sheet with everything about it: below the map on a phone, beside it on a wide screen. */
export function RideScreen({
  seat,
  driver,
  areas,
  onMap,
  children,
}: {
  seat: PassengerView | undefined;
  driver?: LatLng | null;
  areas?: MapArea[];
  /** A button that floats over the map. */
  onMap?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_27rem] lg:items-start lg:gap-5">
      <div className="relative z-0 h-[38dvh] min-h-64 lg:sticky lg:top-24 lg:h-[max(30rem,calc(100dvh-8rem))]">
        {GOOGLE_MAPS_API_KEY ? (
          <MapsProvider>
            <RideMap pickup={seat?.pickup} dropoff={seat?.drop} driver={driver} className="h-full" />
          </MapsProvider>
        ) : (
          <DhakaMap pickup={seat?.pickup} dropoff={seat?.drop} driver={driver} areas={areas} hideChrome className="h-full" />
        )}
        {onMap}
      </div>
      <section className="relative z-10 -mt-6 space-y-5 rounded-[1.75rem] border border-line bg-white px-5 pt-3 pb-6 shadow-sheet lg:mt-0 lg:pt-6">
        <div aria-hidden className="mx-auto h-1.5 w-12 rounded-full bg-edge lg:hidden" />
        {children}
      </section>
    </div>
  );
}

const STEPS = ['Requested', 'Driver found', 'Driver is here', 'On the trip', 'Arrived'];
const STEP_OF: Record<RidePart, number> = { SEARCH: 0, COMING: 1, HERE: 2, TRIP: 3, HANDOVER: 3 };

/** How far the ride is. */
export function RideSteps({ part }: { part: RidePart }) {
  const current = STEP_OF[part];
  return (
    <div>
      <div aria-hidden className="grid grid-cols-5 gap-1.5">
        {STEPS.map((step, index) => (
          <span key={step} className={cn('h-1.5 rounded-full', index <= current ? 'bg-brand' : 'bg-line')} />
        ))}
      </div>
      <p className="mt-2 text-note font-semibold text-brand">
        Step {current + 1} of {STEPS.length}: {STEPS[current]}
      </p>
    </div>
  );
}

/** The PIN proves that the right rider got in: the API gives it to the owner of the seat only. */
export function PinCard({ pin }: { pin: string }) {
  return (
    <section aria-label="Your pickup PIN" className="rounded-2xl bg-brand-pale p-5 text-center">
      <p className="text-sm font-semibold text-brand-dark">Your pickup PIN</p>
      {/* The last letter has space behind it too: as much again before the first one keeps the PIN in the middle. */}
      <p className="mt-1 pl-[0.3em] font-mono text-5xl font-bold tracking-[0.3em] text-ink tabular-nums">{pin}</p>
      <p className="mt-2 text-note text-brand-dark">Check the number plate first. Tell the PIN to the driver only when you are inside the vehicle.</p>
    </section>
  );
}

/** Who is coming and in which vehicle, so that the rider gets into the right one. */
export function DriverRow({ ride }: { ride: RideView }) {
  const name = driverName(ride);
  return (
    <div className="flex items-center gap-3.5">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-tint text-card font-semibold text-brand-deep">
        {ride.driver_first_name ? name[0].toUpperCase() : <CarTaxiFront className="size-6" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-card font-semibold text-ink">{name}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-note text-muted">
          {ride.driver_rating != null && (
            <>
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
              <span>
                {ride.driver_rating.toFixed(1)}
                <span className="sr-only"> of 5 stars</span> ·
              </span>
            </>
          )}
          {VEHICLE_LABEL[ride.vehicle_type]}
        </p>
      </div>
      {ride.vehicle_reg_no && (
        <p className="max-w-[45%] shrink-0 rounded-lg border-2 border-ink px-2.5 py-1.5 text-center font-mono text-note font-bold text-ink">
          <span className="sr-only">Number plate </span>
          {/* A new line only between two words, not inside "11-2345". */}
          {ride.vehicle_reg_no.split(' ').map((word, index) => (
            <Fragment key={index}>
              {index > 0 && ' '}
              <span className="inline-block">{word}</span>
            </Fragment>
          ))}
        </p>
      )}
    </div>
  );
}

/** From where to where, in what, and for how much. */
export function TripFacts({ ride, seat }: { ride: RideView; seat: PassengerView | undefined }) {
  return (
    <div className="space-y-3 rounded-xl border border-line p-4">
      {(ride.is_shared || ride.women_only) && (
        <p className="flex flex-wrap gap-2">
          {ride.is_shared && (
            <Badge tone="teal">
              <Users className="size-3" aria-hidden />
              Shared · {ride.seats_total - ride.seats_free} of {ride.seats_total} seats taken
            </Badge>
          )}
          {ride.women_only && <Badge tone="violet">Women only</Badge>}
        </p>
      )}
      <DetailList
        items={[
          { label: 'From', value: originOf(seat) },
          { label: 'To', value: destinationOf(seat) },
          { label: 'Vehicle', value: `${VEHICLE_LABEL[ride.vehicle_type]} · ${formatKm(seat?.distance_km)}` },
          { label: fareLabel(ride, seat), value: formatTk(seat?.fare_bdt) },
          { label: 'Legal limit (BRTA)', value: formatTk(seat?.ceiling_bdt) },
        ]}
      />
    </div>
  );
}

/** Who else is in the vehicle. The API gives a first name and a rating, and nothing more. */
export function CoRiders({ ride, seat }: { ride: RideView; seat: PassengerView | undefined }) {
  const others = ride.passengers.filter(({ id, status }) => id !== seat?.id && status !== 'CANCELLED');
  return (
    <section aria-label="Co-riders" className="space-y-2 rounded-xl border border-line p-4">
      <p className="text-sm font-semibold text-ink">{others.length > 0 ? 'You share this ride with' : 'Nobody has joined yet'}</p>
      {others.map((rider) => (
        <p key={rider.id} className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
          <span>
            {riderName(rider)}
            {rider.rider_rating != null && ` · ${rider.rider_rating.toFixed(1)} ★`}
          </span>
          <StatusBadge status={rider.status} />
        </p>
      ))}
      <p className="text-note text-muted">
        {others.length === 0 && 'Your fare stays the same if someone does. '}
        They see your first name and rating, never your phone number or drop-off address.
      </p>
    </section>
  );
}
