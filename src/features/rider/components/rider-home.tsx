'use client';

import { ArrowRight, Clock3, MapPin, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { PageSkeleton } from '@/components/ui/feedback';
import { TextLink } from '@/components/ui/text-link';
import { greeting } from '@/features/dashboard/dashboard';
import { useNearbyFloods } from '@/features/flood/hooks';
import { useSession } from '@/features/identity/hooks';
import { useNow } from '@/features/ops/use-now';
import { DriverInviteBanner } from '@/features/trips/components/driver-invite-banner';
import { LocationPicker } from '@/features/trips/components/location-picker';
import { useMyJoinRequests, useMyRides } from '@/features/trips/hooks';
import { isBookable, isSamePlace, selectionOf, TRIP_KM } from '@/features/trips/selection';
import { driverLabel, isRideLiveForRider, mySeat, openInvites, type RideView } from '@/features/trips/types';
import { cn } from '@/lib/cn';
import { firstName, formatKm, formatRelative, formatShortDay, formatTk } from '@/lib/format';
import type { LatLng, Place } from '@/lib/geo';
import { destinationOf, originOf, placeIdeas, rideHeadline } from '../logic';
import { setTripPlan, useTripPlan } from '../trip-plan';
import { PlaceField, PlaceFields } from './place-field';

/** R04 Home: where are you, and where to? A ride that is on comes first: a rider has one at a time. */
export function RiderHome() {
  const router = useRouter();
  const now = useNow(60_000);
  const { data: user, isPending } = useSession();
  const rides = useMyRides(1, 10, true);
  const requests = useMyJoinRequests(Boolean(user));
  const [dismissed, setDismissed] = useState<number[]>([]);

  if (isPending || rides.isPending) return <PageSkeleton />;

  const mine = rides.data?.items ?? [];
  const live = mine.find((ride) => isRideLiveForRider(ride, user?.id));
  // Once a driver has accepted the ride, the API refuses every other seat.
  const invites = !live || live.status === 'REQUESTED' ? openInvites(requests.data, dismissed) : [];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">
        {now ? greeting(now) : 'Hello'}
        {user && `, ${firstName(user.fullName)}`}
      </h1>
      <ErrorAlert error={rides.error} title="Could not load your rides" />
      {invites.map((invite) => (
        <DriverInviteBanner
          key={invite.id}
          invite={invite}
          onAccepted={(rideId) => router.push(rideId ? `/rider/ride/${rideId}` : '/rider/rides')}
          onDismiss={() => setDismissed((known) => [...known, invite.id])}
        />
      ))}
      {live ? <LiveRide ride={live} viewerId={user?.id} /> : <PlanTrip rides={mine} viewerId={user?.id} />}
    </div>
  );
}

function LiveRide({ ride, viewerId }: { ride: RideView; viewerId: number | undefined }) {
  const seat = mySeat(ride, viewerId);
  return (
    <Card className="max-w-2xl">
      <CardHeader title={rideHeadline(ride, seat)} description={`Ride #${ride.id}`} actions={<StatusBadge status={ride.status} />} />
      <CardBody className="space-y-5">
        <DetailList
          items={[
            { label: 'From', value: originOf(seat) },
            { label: 'To', value: destinationOf(seat) },
            ...(ride.driver_id === null ? [] : [{ label: 'Driver', value: [driverLabel(ride), ride.vehicle_reg_no].filter(Boolean).join(' · ') }]),
            { label: 'Your fare', value: formatTk(seat?.fare_bdt) },
          ]}
        />
        <ButtonLink href={`/rider/ride/${ride.id}`} size="lg" className="w-full">
          Open your ride <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      </CardBody>
    </Card>
  );
}

function PlanTrip({ rides, viewerId }: { rides: RideView[]; viewerId: number | undefined }) {
  const plan = useTripPlan();
  const { pickup, dropoff } = plan;
  const [changing, setChanging] = useState(false);
  const setPickup = (place: Place | null) => setTripPlan(selectionOf(place, dropoff));
  const setDropoff = (place: Place | null) => setTripPlan(selectionOf(pickup, place));

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(22.5rem,0.85fr)_minmax(0,1.45fr)] lg:grid-rows-[auto_1fr] lg:items-start">
      <PlaceFields>
        <div className="space-y-4">
          <FloodNews near={pickup} />
          <Card>
            <CardBody className="space-y-4">
              <div className="flex items-center gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-pale text-brand">
                  <MapPin className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-note text-muted">Pickup</span>
                  <span className="block truncate text-body font-semibold text-ink">{pickup?.label ?? 'Not set yet'}</span>
                </span>
                {pickup && (
                  <Button variant="ghost" size="sm" aria-expanded={changing} onClick={() => setChanging((open) => !open)}>
                    Change
                  </Button>
                )}
              </div>
              {(changing || !pickup) && (
                <PlaceField
                  label="Where are you?"
                  value={pickup}
                  placeholder="Search your pickup"
                  onClear={() => setPickup(null)}
                  onSelect={(place) => {
                    setPickup(place);
                    setChanging(false);
                  }}
                />
              )}
              <PlaceField label="Where to?" value={dropoff} near={pickup} placeholder="Search a place" onClear={() => setDropoff(null)} onSelect={setDropoff} />
            </CardBody>
          </Card>
        </div>
      </PlaceFields>

      <div className="h-72 sm:h-96 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[max(30rem,calc(100dvh-10rem))]">
        <LocationPicker minimal selection={plan} onChange={setTripPlan} />
      </div>

      <div className="space-y-4">
        {isBookable(plan) ? (
          <ButtonLink href="/rider/choose" size="lg" className="w-full">
            Choose ride · {formatKm(plan.distanceKm)} <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        ) : (
          <>
            {isSamePlace(plan) && <Alert tone="warning">Pickup and drop-off are the same place. Choose another one.</Alert>}
            {plan.distanceKm > TRIP_KM.max && <Alert tone="warning">A ride can be at most {TRIP_KM.max} km.</Alert>}
            <Button size="lg" className="w-full" disabled>
              Choose ride <ArrowRight className="size-4" aria-hidden />
            </Button>
          </>
        )}
        <Card aria-label="Places you may go to">
          <ul className="divide-y divide-line">
            {placeIdeas(rides, viewerId).map(({ place, lastTripAt }) => {
              const chosen = dropoff?.label === place.label;
              const Icon = lastTripAt ? Clock3 : MapPin;
              return (
                <li key={place.label}>
                  <button
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => setDropoff(place)}
                    className={cn(
                      'flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors',
                      'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
                      chosen ? 'bg-brand-pale' : 'hover:bg-subtle',
                    )}
                  >
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', chosen ? 'bg-brand text-white' : 'bg-brand-pale text-brand')}>
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{place.label}</span>
                      <span className="block text-note text-muted">{lastTripAt ? `Last trip ${formatShortDay(lastTripAt)}` : 'Well-known place'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        <p className="flex items-center gap-2 text-note text-muted">
          <Users className="size-4 shrink-0 text-brand" aria-hidden />
          <span>
            Someone may already drive your way. <TextLink href={isBookable(plan) ? '/rider/going-your-way' : '/rider/share'}>See shared rides</TextLink>
          </span>
        </p>
      </div>
    </div>
  );
}

/** Only what people have reported near the pickup. Without a report there is no news. */
function FloodNews({ near }: { near: LatLng | null }) {
  const reports = useNearbyFloods(near).data ?? [];
  const newest = reports.reduce((a, b) => (a && a.created_at > b.created_at ? a : b), reports[0]);
  if (!newest) return null;
  const isConfirmed = reports.some(({ confirmed }) => confirmed);
  // The one who reported it is the first of the people that the API counts.
  const said = Math.max(...reports.map(({ confirmations }) => confirmations), 0);
  return (
    <Alert tone="warning" title="Deep water near your pickup">
      {newest.note ?? 'A road is flooded'}, {formatRelative(newest.created_at)}
      {reports.length > 1 && ` and ${reports.length - 1} more`}. {isConfirmed ? 'Bikes are not sent through it.' : `${said} of ${newest.confirmations_needed} people confirmed it.`}{' '}
      <TextLink href="/rider/report-flood">See the reports</TextLink>
    </Alert>
  );
}
