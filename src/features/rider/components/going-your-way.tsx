'use client';

import { Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { TextLink } from '@/components/ui/text-link';
import { useHydrated } from '@/components/ui/use-hydrated';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { useSession } from '@/features/identity/hooks';
import { DriverInvites } from '@/features/trips/components/driver-invites';
import { useCreateJoinRequest, useMyJoinRequests, useMyRides, useNearbyOffers, useQuote } from '@/features/trips/hooks';
import { isBookable, type TripSelection } from '@/features/trips/selection';
import { driverName, isRideLiveForRider, type JoinRequestView, type NearbyOffer, type QuoteResult } from '@/features/trips/types';
import type { Place } from '@/lib/geo';
import { formatKm, formatTk } from '@/lib/format';
import { clock, useSecondsUntil } from '@/lib/use-seconds-until';
import { shortLabel } from '../logic';
import { useTripPlan } from '../trip-plan';

const RADIUS_KM = 5;

type Trip = TripSelection & { pickup: Place; dropoff: Place };

/** R10 Rides going your way: drivers with a free seat near the pickup, for the trip chosen on the home page. */
export function RidesGoingYourWay() {
  const plan = useTripPlan();
  // The plan is in this browser: the server cannot know it.
  if (!useHydrated()) return <PageSkeleton />;
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Rides going your way"
        description={isBookable(plan) ? `${shortLabel(plan.pickup.label)} to ${shortLabel(plan.dropoff.label)} · ${formatKm(plan.distanceKm)}` : 'You share the vehicle and pay less. Your drop-off does not change.'}
      />
      {isBookable(plan) ? (
        <Offers trip={plan} />
      ) : (
        <Card>
          <EmptyState title="Choose where to go first" description="Then you see who drives your way." action={<ButtonLink href="/rider">Choose the places</ButtonLink>} />
        </Card>
      )}
    </div>
  );
}

function Offers({ trip }: { trip: Trip }) {
  const { data: user } = useSession();
  const live = useMyRides(1, 10, true).data?.items.find((ride) => user && isRideLiveForRider(ride, user.id));
  const offers = useNearbyOffers({ lat: trip.pickup.lat, lng: trip.pickup.lng, radius_km: RADIUS_KM });
  // An invite of a driver is not a request of this rider: it shows above, with its own buttons.
  const requests = (useMyJoinRequests().data ?? []).filter((one) => one.initiated_by === 'RIDER');
  const found = offers.data ?? [];
  const input = {
    distance_km: trip.distanceKm,
    is_shared: true,
    origin_lat: trip.pickup.lat,
    origin_lng: trip.pickup.lng,
    dest_lat: trip.dropoff.lat,
    dest_lng: trip.dropoff.lng,
  };
  const car = useQuote({ vehicle_type: 'CAR', ...input }, found.some((offer) => offer.vehicle_type === 'CAR'));
  const cng = useQuote({ vehicle_type: 'CNG', ...input }, found.some((offer) => offer.vehicle_type === 'CNG'));

  // Once a driver has accepted the ride, or this rider got a seat, the API refuses every other seat.
  if (live && live.status !== 'REQUESTED') {
    return (
      <Alert tone="success" title={`You are on ride #${live.id}`}>
        <p>{live.is_shared ? 'You have a seat on this ride.' : 'A driver has taken your ride.'}</p>
        <ButtonLink href={`/rider/ride/${live.id}`} size="sm" className="mt-2">
          Open your ride
        </ButtonLink>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <DriverInvites />
      <ErrorAlert error={offers.error} title="The rides near you did not load" />
      {offers.isPending ? (
        <PageSkeleton />
      ) : (
        !offers.isError &&
        found.length === 0 && (
          <Card>
            <EmptyState
              icon={<Users className="size-5" aria-hidden />}
              title={`Nobody within ${RADIUS_KM} km drives your way now`}
              description="Book a shared ride yourself: then others can join you, and you pay less at once."
            />
          </Card>
        )
      )}
      {found.map((offer) => (
        <Offer
          key={`${offer.kind}-${offer.ride_id ?? offer.route_offer_id}`}
          offer={offer}
          trip={trip}
          quote={offer.vehicle_type === 'CNG' ? cng.data : car.data}
          request={requests.find((one) => (offer.kind === 'RIDE' ? one.ride_id === offer.ride_id : one.route_offer_id === offer.route_offer_id))}
        />
      ))}
      <ButtonLink href={live ? `/rider/ride/${live.id}` : '/rider/choose'} variant="secondary" size="lg" className="w-full">
        No thanks, keep my own ride
      </ButtonLink>
      <p className="text-center text-note text-muted">
        Two seats, or a wider search? <TextLink href="/rider/share">Share a ride</TextLink>
      </p>
    </div>
  );
}

/** One driver with a free seat. The rider gets it only when the driver agrees. */
function Offer({ offer, trip, quote, request }: { offer: NearbyOffer; trip: Trip; quote: QuoteResult | undefined; request: JoinRequestView | undefined }) {
  const join = useCreateJoinRequest();
  const name = driverName(offer);
  const seconds = useSecondsUntil(request?.status === 'PENDING' ? request.expires_at : null);

  function ask() {
    join.mutate({
      ...(offer.kind === 'RIDE' ? { ride_id: offer.ride_id ?? undefined } : { route_offer_id: offer.route_offer_id ?? undefined }),
      seats: 1,
      pickup_lat: trip.pickup.lat,
      pickup_lng: trip.pickup.lng,
      dropoff_lat: trip.dropoff.lat,
      dropoff_lng: trip.dropoff.lng,
      distance_km: trip.distanceKm,
    });
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-start gap-3.5">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-tint text-card font-semibold text-brand-deep">
            {name[0].toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold text-ink">
              {name}
              {offer.driver_rating != null && <span className="font-medium text-muted"> · {offer.driver_rating.toFixed(1)} ★</span>}
            </p>
            <p className="text-note text-muted">
              {VEHICLE_LABEL[offer.vehicle_type]} · {offer.seats_available} {offer.seats_available === 1 ? 'seat' : 'seats'} free · {formatKm(offer.distance_km)} from your pickup
            </p>
            <Badge tone={offer.kind === 'RIDE' ? 'teal' : 'blue'} className="mt-2">
              {offer.kind === 'RIDE' ? 'On a ride now' : 'Plans to drive your way'}
            </Badge>
          </div>
          {quote && (
            <p className="shrink-0 text-right">
              <span className="block text-card font-bold text-ink tabular-nums">{formatTk(quote.fare_share_bdt)}</span>
              {quote.total_fare_bdt > quote.fare_share_bdt && <s className="block text-note text-muted tabular-nums">{formatTk(quote.total_fare_bdt)}</s>}
            </p>
          )}
        </div>
        {seconds > 0 ? (
          <Alert>
            Asked. {name} can answer for another {clock(seconds)}.
          </Alert>
        ) : (
          <>
            {request?.status === 'DECLINED' && <Alert tone="warning">{name} said no to your last request.</Alert>}
            {(request?.status === 'EXPIRED' || request?.status === 'PENDING') && <Alert tone="warning">{name} did not answer your last request.</Alert>}
            <Button size="lg" className="w-full" loading={join.isPending} onClick={ask}>
              Ask {name} to join
            </Button>
          </>
        )}
        <ErrorAlert error={join.error} title="The request was not sent" />
      </CardBody>
    </Card>
  );
}
