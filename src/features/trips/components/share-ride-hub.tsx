'use client';

import { ArrowRight, Car, Clock, Navigation, RefreshCw, ShieldCheck, UserPlus, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, PageSkeleton, Spinner } from '@/components/ui/feedback';
import { Field, Select } from '@/components/ui/field';
import { formatDateTime, formatKm, formatTk } from '@/lib/format';
import { useCreateJoinRequest, useMyJoinRequests, useNearbyOffers, useQuote } from '../hooks';
import { type NearbyOffer, remainingSeconds } from '../types';
import { DriverInviteBanner } from './driver-invite-banner';
import { LivePollIndicator } from './live-poll-indicator';
import { LocationPicker, type TripSelection } from './location-picker';

const FALLBACK_SEARCH_CENTER = { lat: 23.7806, lng: 90.407 };

function LiveCountdownLabel({ expiresAt }: { expiresAt: string }) {
  const [sec, setSec] = useState(() => remainingSeconds(expiresAt));
  useEffect(() => {
    const sync = () => setSec(remainingSeconds(expiresAt));
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs text-amber-800 tabular-nums">
      <Clock className="size-3.5" aria-hidden />
      {sec > 0 ? `${sec} s left` : 'Expired'}
    </span>
  );
}

/**
 * R7 · Share a ride. Searches nearby running shared rides and open driver
 * route offers around the chosen pickup, previews the locked shared fare before
 * asking, tracks outgoing join requests, and surfaces incoming driver invites (R6/R6b).
 */
export function ShareRideHub() {
  const router = useRouter();
  const [selection, setSelection] = useState<TripSelection>({
    pickup: null,
    dropoff: null,
    distanceKm: 0,
    durationMin: null,
    source: 'straight-line',
  });
  const [radiusKm, setRadiusKm] = useState(5);
  const [selectedOffer, setSelectedOffer] = useState<NearbyOffer | null>(null);
  const [seats, setSeats] = useState(1);

  const hasEndpoints = Boolean(selection.pickup && selection.dropoff);
  const samePlace = Boolean(
    selection.pickup &&
      selection.dropoff &&
      Math.abs(selection.pickup.lat - selection.dropoff.lat) < 0.0001 &&
      Math.abs(selection.pickup.lng - selection.dropoff.lng) < 0.0001,
  );

  const offersCenter = selection.pickup ?? FALLBACK_SEARCH_CENTER;
  const offersQuery = useNearbyOffers({
    lat: offersCenter.lat,
    lng: offersCenter.lng,
    radius_km: radiusKm,
  });
  const requestsQuery = useMyJoinRequests();
  const joinMutation = useCreateJoinRequest();

  const quoteQuery = useQuote(
    {
      vehicle_type: selectedOffer?.vehicle_type ?? 'CAR',
      distance_km: Math.max(0.5, selection.distanceKm),
      is_shared: true,
    },
    Boolean(selectedOffer && hasEndpoints && !samePlace),
  );

  const offers = offersQuery.data ?? [];
  const allRequests = requestsQuery.data ?? [];
  const activeInvites = allRequests.filter(
    (r) => r.initiated_by === 'DRIVER' && r.status === 'PENDING' && remainingSeconds(r.expires_at) > 0,
  );
  const [dismissedIds, setDismissedIds] = useState<number[]>([]);
  const visibleInvites = activeInvites.filter((inv) => !dismissedIds.includes(inv.id));

  function openJoinDialog(offer: NearbyOffer) {
    joinMutation.reset();
    setSelectedOffer(offer);
    setSeats(1);
  }

  function submitJoin() {
    if (!selectedOffer || !selection.pickup || !selection.dropoff || samePlace) return;
    const target =
      selectedOffer.kind === 'RIDE' && selectedOffer.ride_id !== null
        ? { ride_id: selectedOffer.ride_id }
        : selectedOffer.route_offer_id !== null
          ? { route_offer_id: selectedOffer.route_offer_id }
          : null;
    if (!target) return;

    joinMutation.mutate(
      {
        ...target,
        seats,
        pickup_lat: selection.pickup.lat,
        pickup_lng: selection.pickup.lng,
        dropoff_lat: selection.dropoff.lat,
        dropoff_lng: selection.dropoff.lng,
        distance_km: Math.max(0.5, selection.distanceKm),
      },
      {
        onSuccess: () => setSelectedOffer(null),
      },
    );
  }

  return (
    <div className="space-y-6">
      {/* Incoming Driver Invites (R6 / R6b) */}
      {visibleInvites.map((invite) => (
        <DriverInviteBanner
          key={invite.id}
          invite={invite}
          onAccepted={() => router.push('/rider')}
          onDismiss={() => setDismissedIds((prev) => [...prev, invite.id])}
        />
      ))}

      {/* Route & Radius Selector */}
      <Card>
        <CardHeader
          title="Your shared trip route"
          description="Choose pickup, drop-off, and search radius. Each fare is fixed before you ask."
          actions={
            <div className="w-36">
              <Select
                aria-label="Search radius"
                value={String(radiusKm)}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
              >
                <option value="3">Within 3 km</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="20">Within 20 km</option>
              </Select>
            </div>
          }
        />
        <CardBody>
          <LocationPicker selection={selection} onChange={setSelection} />
        </CardBody>
      </Card>

      {/* Nearby Shared Rides & Route Offers */}
      <Card>
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <span>Drivers heading your way</span>
              <Badge tone="teal">{offers.length} found</Badge>
            </span>
          }
          description="Running shared rides with free seats and open route offers, nearest first."
          actions={
            <div className="flex items-center gap-2">
              <LivePollIndicator
                dataUpdatedAt={offersQuery.dataUpdatedAt}
                isFetching={offersQuery.isFetching}
                onRefresh={() => void offersQuery.refetch()}
              />
              <Button variant="secondary" size="sm" onClick={() => void offersQuery.refetch()}>
                <RefreshCw className="size-3.5" aria-hidden />
                Refresh
              </Button>
            </div>
          }
        />
        <CardBody>
          {offersQuery.isLoading ? (
            <PageSkeleton />
          ) : offersQuery.isError ? (
            <ErrorAlert error={offersQuery.error} title="Could not load nearby shared rides" />
          ) : offers.length === 0 ? (
            <EmptyState
              icon={<Users className="size-5" aria-hidden />}
              title={`No shared rides within ${radiusKm} km`}
              description="Expand your search radius above, or book your own shared ride so nearby riders can join."
              action={
                <Link href="/rider" className={buttonClass('primary', 'sm')}>
                  Book your own shared ride
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {offers.map((offer) => {
                const key = `${offer.kind}-${offer.ride_id ?? offer.route_offer_id}`;
                const VehicleIcon = offer.vehicle_type === 'CNG' ? Navigation : Car;
                const alreadyPending = allRequests.some(
                  (r) =>
                    r.status === 'PENDING' &&
                    ((offer.kind === 'RIDE' && r.ride_id === offer.ride_id) ||
                      (offer.kind === 'ROUTE_OFFER' && r.route_offer_id === offer.route_offer_id)),
                );

                return (
                  <div
                    key={key}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-colors hover:border-teal-300"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={offer.kind === 'RIDE' ? 'teal' : 'blue'}>
                          {offer.kind === 'RIDE' ? 'Running ride' : 'Heading this way'}
                        </Badge>
                        <Badge tone="green">
                          {offer.seats_available} {offer.seats_available === 1 ? 'seat' : 'seats'} free
                        </Badge>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <VehicleIcon className="size-4 text-teal-700" aria-hidden />
                          <span>
                            Driver #{offer.driver_id} · {offer.vehicle_type}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {formatKm(offer.distance_km)} from your pickup · Status:{' '}
                          <span className="font-medium text-slate-700">{offer.status}</span>
                        </p>
                      </div>

                      {offer.expires_at && <LiveCountdownLabel expiresAt={offer.expires_at} />}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs text-slate-500">
                        {offer.ride_id ? `Ride #${offer.ride_id}` : `Offer #${offer.route_offer_id}`}
                      </span>
                      <Button
                        variant={alreadyPending ? 'secondary' : 'primary'}
                        size="sm"
                        disabled={!hasEndpoints || samePlace || alreadyPending}
                        onClick={() => openJoinDialog(offer)}
                      >
                        <UserPlus className="size-3.5" aria-hidden />
                        {alreadyPending ? 'Requested' : !hasEndpoints ? 'Pick drop-off' : 'Ask to join'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Join Requests & Invite History */}
      <Card>
        <CardHeader
          title="My join requests & invites"
          description="You are added to a ride only when both sides agree. One request per ride at a time."
        />
        <CardBody>
          {requestsQuery.isLoading ? (
            <PageSkeleton />
          ) : requestsQuery.isError ? (
            <ErrorAlert error={requestsQuery.error} title="Could not load join requests" />
          ) : allRequests.length === 0 ? (
            <EmptyState
              title="No join requests yet"
              description="Pick a driver heading your way above to request a seat with a locked shared fare."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {allRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-sm"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {req.ride_id ? `Ride #${req.ride_id}` : `Offer #${req.route_offer_id}`}
                      </span>
                      <StatusBadge status={req.status} />
                      <Badge tone={req.initiated_by === 'DRIVER' ? 'violet' : 'gray'}>
                        {req.initiated_by === 'DRIVER' ? 'Driver invite' : 'Your request'}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {req.seats} {req.seats === 1 ? 'seat' : 'seats'} · {formatKm(req.distance_km)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Locked quote <strong className="text-slate-800">{formatTk(req.quoted_fare_bdt)}</strong>{' '}
                      (BRTA cap {formatTk(req.ceiling_bdt)}) · Sent {formatDateTime(req.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {req.status === 'PENDING' && <LiveCountdownLabel expiresAt={req.expires_at} />}
                    {req.status === 'ACCEPTED' && req.ride_id && (
                      <Link href="/rider" className={buttonClass('primary', 'sm')}>
                        Open Ride #{req.ride_id}
                        <ArrowRight className="size-3.5" aria-hidden />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Join Request Preview & Confirm Dialog (R7) */}
      <Dialog
        open={Boolean(selectedOffer)}
        onClose={() => {
          setSelectedOffer(null);
          joinMutation.reset();
        }}
        title={
          selectedOffer
            ? `Ask Driver #${selectedOffer.driver_id} to join (${selectedOffer.vehicle_type})`
            : ''
        }
        footer={
          <>
            <Button
              variant="secondary"
              disabled={joinMutation.isPending}
              onClick={() => setSelectedOffer(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={joinMutation.isPending}
              disabled={!hasEndpoints || samePlace || quoteQuery.isPending}
              onClick={submitJoin}
            >
              Send request
              {quoteQuery.data ? ` · ${formatTk(quoteQuery.data.fare_share_bdt * seats)}` : ''}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {joinMutation.isError && (
            <ErrorAlert error={joinMutation.error} title="Could not send join request" />
          )}

          {samePlace && (
            <Alert tone="warning" title="Choose different pickup and drop-off points">
              Pickup and drop-off cannot be the same place.
            </Alert>
          )}

          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-teal-900 uppercase">
                Locked shared fare
              </span>
              {quoteQuery.isPending ? (
                <Spinner label="Quoting..." />
              ) : quoteQuery.data ? (
                <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {formatTk(quoteQuery.data.fare_share_bdt)}
                  {seats > 1 ? ` × ${seats} seats` : ' / seat'}
                </span>
              ) : null}
            </div>
            {quoteQuery.data && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-teal-800">
                <ShieldCheck className="size-3.5" aria-hidden />
                {quoteQuery.data.share_discount_percent}% shared discount · BRTA cap{' '}
                {formatTk(quoteQuery.data.brta_ceiling_bdt)}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-600">
              Route: {selection.pickup?.label ?? '—'} → {selection.dropoff?.label ?? '—'} (
              {formatKm(selection.distanceKm)})
            </p>
          </div>

          <Field label="Seats needed">
            <Select value={String(seats)} onChange={(e) => setSeats(Number(e.target.value))}>
              <option value="1">1 seat</option>
              {selectedOffer && selectedOffer.seats_available >= 2 && (
                <option value="2">2 seats</option>
              )}
            </Select>
          </Field>

          <p className="text-xs text-slate-500">
            You are only booked when the driver accepts. If the last seat is taken first, nothing is charged.
          </p>
        </div>
      </Dialog>
    </div>
  );
}
