'use client';

import { Banknote, Bike, Car, CarTaxiFront, KeyRound, type LucideIcon, ShieldCheck, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, DetailList } from '@/components/ui/card';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { ChoiceCards, FieldSet, Segmented } from '@/components/ui/field';
import { TextLink } from '@/components/ui/text-link';
import { useHydrated } from '@/components/ui/use-hydrated';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { useGender, useSession } from '@/features/identity/hooks';
import { LocationPicker } from '@/features/trips/components/location-picker';
import { useCreateRide, useMyRides, useQuote } from '@/features/trips/hooks';
import { isBookable, type TripSelection } from '@/features/trips/selection';
import { isRideLiveForRider, type QuoteResult, VEHICLE_TYPES, type VehicleType } from '@/features/trips/types';
import type { Place } from '@/lib/geo';
import { formatKm, formatTk } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { useOnLeave } from '@/lib/use-on-leave';
import { shortLabel } from '../logic';
import { setTripPlan, useTripPlan } from '../trip-plan';
import type { RideOption } from '../types';

const VEHICLE_ICON: Record<VehicleType, LucideIcon> = { CAR: Car, CNG: CarTaxiFront, BIKE: Bike };
const OPTION_LABEL: Record<RideOption, string> = { SOLO: 'Solo', SHARED: 'Shared', WOMEN_ONLY: 'Women only' };

/** R05 Choose a ride: the vehicle, and alone or with others. The prices are those of the API at this moment. */
export function ChooseRide() {
  const plan = useTripPlan();
  // The plan is in this browser: the server cannot know it.
  if (!useHydrated()) return <PageSkeleton />;
  if (!isBookable(plan)) {
    return (
      <Card>
        <EmptyState
          title="Choose where to go first"
          description="Set a pickup and a drop-off. Then you see the price of every ride."
          action={<ButtonLink href="/rider">Choose the places</ButtonLink>}
        />
      </Card>
    );
  }
  return <BookingForm plan={plan} />;
}

/** The price for one person now. Undefined while the API works it out: an older price would be a wrong one. */
function useFare(plan: TripSelection & { pickup: Place; dropoff: Place }, vehicle: VehicleType, isShared: boolean, enabled = true) {
  const { pickup, dropoff } = plan;
  // With both ends the API also checks the way: some vehicles may not go through deep water or a closed zone.
  const quote = useQuote(
    { vehicle_type: vehicle, distance_km: plan.distanceKm, is_shared: isShared, origin_lat: pickup.lat, origin_lng: pickup.lng, dest_lat: dropoff.lat, dest_lng: dropoff.lng },
    enabled,
  );
  return { quote: quote.isPlaceholderData ? undefined : quote.data, error: quote.error };
}

function BookingForm({ plan }: { plan: TripSelection & { pickup: Place; dropoff: Place } }) {
  const router = useRouter();
  const { data: user } = useSession();
  const live = useMyRides(1, 10, false).data?.items.find((ride) => user && isRideLiveForRider(ride, user.id));
  const women = useGender().data?.women_only_sharing;
  const createRide = useCreateRide();
  const { pickup, dropoff, distanceKm } = plan;
  const form = useForm(() => import('../forms').then((rules) => rules.bookingForm), { pickup, dropoff, distanceKm, vehicle: 'CAR', option: 'SOLO' });
  const { vehicle, option } = form.values;
  // Back from the ride: this booking is done, and the page says that there is a ride already.
  useOnLeave(() => {
    if (form.sent) form.reset();
  });

  const alone: Record<VehicleType, ReturnType<typeof useFare>> = {
    CAR: useFare(plan, 'CAR', false),
    CNG: useFare(plan, 'CNG', false),
    BIKE: useFare(plan, 'BIKE', false),
  };
  const together = useFare(plan, vehicle, true, vehicle !== 'BIKE');
  const { quote, error } = option === 'SOLO' ? alone[vehicle] : together;
  const blocked = VEHICLE_TYPES.map((type) => alone[type].quote).find(Boolean)?.blocked ?? {};

  function chooseVehicle(next: VehicleType) {
    form.set('vehicle', next);
    if (next === 'BIKE') form.set('option', 'SOLO');
  }

  // Not while this page is booking: then that ride is the new one.
  if (live && !form.busy && !form.sent) {
    return (
      <Card>
        <EmptyState
          title="You already have a ride"
          description="You can have one ride at a time. Finish it or cancel it before you book another one."
          action={<ButtonLink href={`/rider/ride/${live.id}`}>Open your ride</ButtonLink>}
        />
      </Card>
    );
  }

  const minutes = quote?.predicted_minutes ?? plan.durationMin;
  const reason = blocked[vehicle];

  return (
    <form
      className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(22.5rem,0.85fr)] lg:items-start"
      {...form.sendTo(async (trip) => {
        const ride = await createRide.mutateAsync({
          origin: trip.pickup.label,
          destination: trip.dropoff.label,
          origin_lat: trip.pickup.lat,
          origin_lng: trip.pickup.lng,
          dest_lat: trip.dropoff.lat,
          dest_lng: trip.dropoff.lng,
          distance_km: trip.distanceKm,
          vehicle_type: trip.vehicle,
          is_shared: trip.option !== 'SOLO',
          women_only: trip.option === 'WOMEN_ONLY',
        });
        router.push(`/rider/ride/${ride.id}`);
      })}
    >
      <div className="hidden lg:sticky lg:top-24 lg:block lg:h-[max(30rem,calc(100dvh-8rem))]">
        <LocationPicker minimal autoLocatePickup={false} disabled={form.busy} selection={plan} onChange={setTripPlan} />
      </div>

      <div className="space-y-5">
        <PageHeader
          back={{ href: '/rider', label: 'Change the places' }}
          title={`${shortLabel(pickup.label)} to ${shortLabel(dropoff.label)}`}
          description={
            <>
              {formatKm(distanceKm)}
              {minutes !== null && ` · about ${minutes} min`}
              {quote && (quote.surge_label ? <Badge tone="amber" className="ml-2">{quote.surge_label}</Badge> : ' · No surge')}
            </>
          }
        />

        <FieldSet label="Vehicle" error={form.problem('vehicle')}>
          <Segmented
            name="vehicle"
            value={vehicle}
            onChange={chooseVehicle}
            options={VEHICLE_TYPES.map((type) => {
              const Icon = VEHICLE_ICON[type];
              return {
                value: type,
                disabled: form.busy || Boolean(blocked[type]),
                label: (
                  <>
                    <Icon className="size-4.5" aria-hidden />
                    {VEHICLE_LABEL[type]}
                    <span className="font-medium text-muted tabular-nums">{fareText(alone[type].quote)}</span>
                  </>
                ),
              };
            })}
          />
          {VEHICLE_TYPES.filter((type) => blocked[type]).map((type) => (
            <p key={type} className="text-note text-warn">
              {VEHICLE_LABEL[type]} is not offered now: {blocked[type]}
            </p>
          ))}
        </FieldSet>

        <FieldSet label="Alone or shared?" error={form.problem('option')} hint={vehicle === 'BIKE' ? 'A bike takes one person, so it cannot be shared.' : undefined}>
          <ChoiceCards
            name="option"
            value={option}
            onChange={(next) => form.set('option', next)}
            options={[
              { value: 'SOLO', disabled: form.busy, title: <Priced fare={alone[vehicle].quote?.fare_share_bdt}>Solo</Priced>, text: 'Just you' },
              ...(vehicle === 'BIKE'
                ? []
                : [
                    { value: 'SHARED' as const, disabled: form.busy, title: <SharedTitle quote={together.quote}>Shared</SharedTitle>, text: 'Others going your way may join. You pay less at once, even if nobody does.' },
                    ...(women?.available && women.eligible
                      ? [{ value: 'WOMEN_ONLY' as const, disabled: form.busy, title: <SharedTitle quote={together.quote}>Women only</SharedTitle>, text: 'Shared, and only women may join.' }]
                      : []),
                  ]),
            ]}
          />
        </FieldSet>
        {option !== 'SOLO' && (
          <p className="flex items-start gap-2 text-note text-muted">
            <Users className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span>
              Co-riders see your first name and rating, never your phone number or exact address.{' '}
              <TextLink href="/rider/going-your-way">Is someone already going your way?</TextLink>
            </span>
          </p>
        )}

        <ErrorAlert error={error} title="The price did not load" />
        {quote && <FareDetails quote={quote} />}

        <Card>
          <CardBody className="space-y-3">
            <Note icon={Banknote} title="Pay in cash at the end">
              Or with bKash in the app, once you have booked.
            </Note>
            <Note icon={KeyRound} title="You get a 4-digit PIN">
              Tell it to the driver only when you are inside the vehicle.
            </Note>
          </CardBody>
        </Card>

        {reason && (
          <Alert tone="warning" title="This vehicle cannot take your way now">
            {reason}
          </Alert>
        )}
        {(form.problem('pickup') || form.problem('dropoff') || form.problem('distanceKm')) && (
          <Alert tone="warning">{form.problem('pickup') ?? form.problem('dropoff') ?? form.problem('distanceKm')}</Alert>
        )}
        <ErrorAlert error={form.error} title="The ride was not booked" />
        {/* Still busy after the booking, until the page of the ride is there: a second press would book again. */}
        <Button type="submit" size="lg" className="w-full" loading={form.busy || form.sent} disabled={!quote || Boolean(reason)}>
          {quote ? `Book ${OPTION_LABEL[option]} · ${formatTk(quote.fare_share_bdt)}` : `Book ${OPTION_LABEL[option]}`}
        </Button>
      </div>
    </form>
  );
}

const fareText = (quote: QuoteResult | undefined) => (quote ? formatTk(quote.fare_share_bdt) : '…');

/** The name of a choice, and its price at the end of the line. */
function Priced({ fare, before, children }: { fare: number | undefined; before?: number; children: ReactNode }) {
  return (
    <span className="flex items-baseline justify-between gap-3">
      <span className="flex flex-wrap items-center gap-2">{children}</span>
      <span className="shrink-0 text-body font-bold tabular-nums">
        {before !== undefined && <s className="mr-2 text-note font-medium text-muted">{formatTk(before)}</s>}
        {fare === undefined ? '…' : formatTk(fare)}
      </span>
    </span>
  );
}

function SharedTitle({ quote, children }: { quote: QuoteResult | undefined; children: ReactNode }) {
  const saves = quote && quote.total_fare_bdt > quote.fare_share_bdt;
  return (
    <Priced fare={quote?.fare_share_bdt} before={saves ? quote.total_fare_bdt : undefined}>
      {children}
      {quote && quote.share_discount_percent > 0 && <Badge tone="green">{quote.share_discount_percent}% off</Badge>}
    </Priced>
  );
}

/** What the fare is made of, and the limit that the law sets. */
function FareDetails({ quote }: { quote: QuoteResult }) {
  return (
    <div className="space-y-2 text-note text-muted">
      <p className="flex items-start gap-2">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        <span>
          Your fare is locked when you book. The legal limit (BRTA) for this trip is <strong className="font-semibold text-ink">{formatTk(quote.brta_ceiling_bdt)}</strong>.
          {quote.surge_label && ' Many riders want a ride now, so it costs more, but never more than the limit.'}
        </span>
      </p>
      <details>
        <summary className="cursor-pointer font-semibold text-brand">How the fare is made</summary>
        <div className="mt-2 rounded-xl border border-line bg-white p-4">
          <DetailList
            items={[
              { label: `First ${quote.base_distance_km} km`, value: formatTk(quote.base_fare_bdt) },
              { label: 'After that', value: `${formatTk(quote.per_km_bdt)} a km` },
              { label: 'Distance', value: formatKm(quote.distance_km) },
              { label: `Time, about ${quote.predicted_minutes} min`, value: formatTk(quote.time_fare_bdt) },
            ]}
          />
        </div>
      </details>
    </div>
  );
}

function Note({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-pale text-brand">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="block text-note text-muted">{children}</span>
      </span>
    </div>
  );
}
