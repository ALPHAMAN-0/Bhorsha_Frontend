'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { useLoad } from '@/hooks/useLoad';
import { useNow } from '@/hooks/useNow';
import { ApiError } from '@/lib/api';
import { api } from '@/lib/client';
import { secondsUntil, serverClock } from '@/lib/clock';
import { formatTime } from '@/lib/messages';
import { areaInSentence, kmWords } from '@/lib/places';
import {
  canAskToShare,
  formatTk,
  isBrokenDown,
  livePassengers,
  riderName,
  seatWords,
  takesJoinRequests,
  vehicleWords,
} from '@/lib/rides';
import {
  invitable,
  invitesFor,
  inviteWords,
  isOfferOpen,
  seatChoices,
  shareableVehicles,
} from '@/lib/sharing';
import type {
  Place,
  Ride,
  RouteOffer,
  SharePrompt,
  Vehicle,
} from '@/lib/types';
import { useDriver } from './DriverProvider';
import { Icon } from './Icon';
import { PlacePicker } from './PlacePicker';
import { ErrorText, TimeLeft } from './ui';

/** More riders in one car: on the running ride, or on the driver's own way somewhere. */
export function SharePage() {
  const { ride, routeOffer } = useDriver();
  const now = useNow(serverClock.now, routeOffer != null);
  const mayOffer = !ride || takesJoinRequests(ride);
  return (
    <div className="share">
      <h1>Fill empty seats</h1>
      {ride && canAskToShare(ride) && <AskToShare key={ride.id} ride={ride} />}
      {ride?.is_shared && !isBrokenDown(ride) && <FillSeats ride={ride} />}
      {isOfferOpen(routeOffer, now) ? (
        <OpenRouteOffer offer={routeOffer} />
      ) : (
        mayOffer &&
        routeOffer !== undefined && <NewRouteOffer ride={ride ?? null} />
      )}
      {ride && !ride.is_shared && !canAskToShare(ride) && (
        <p className="muted">This ride cannot be shared.</p>
      )}
    </div>
  );
}

/* ------------------------------------------------- ask the solo rider (R9) */

/** The question asked on this ride, and when its answer is due by this phone's clock. */
async function askedOn(
  rideId: number,
): Promise<{ prompt: SharePrompt | null; endsAt: number }> {
  try {
    const prompt = await api.sharePrompt(rideId);
    return { prompt, endsAt: Date.now() + prompt.seconds_left * 1000 };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { prompt: null, endsAt: 0 }; // not asked yet
    }
    throw error;
  }
}

function AskToShare({ ride }: { ride: Ride }) {
  const { refresh } = useDriver();
  const [rider] = livePassengers(ride);
  const name = riderName(rider);
  const { busy, error, run } = useAction();
  const [waiting, setWaiting] = useState(false);
  const {
    data,
    error: loadError,
    reload,
  } = useLoad(
    async () => {
      const asked = await askedOn(ride.id);
      setWaiting(asked.prompt?.status === 'PENDING');
      if (asked.prompt?.status === 'ACCEPTED') {
        await refresh(); // the ride is shared: that is told as news, and this card goes
      }
      return asked;
    },
    { everyMs: waiting ? 2_000 : null },
  );
  const now = useNow(Date.now, waiting);

  function ask() {
    void run(async () => {
      await api.askToShare(ride.id);
      await reload();
    });
  }

  if (!data) {
    return <ErrorText>{loadError}</ErrorText>;
  }
  const { prompt, endsAt } = data;
  return (
    <section>
      <h2>Ask {name} to share</h2>
      {prompt === null && (
        <>
          <p className="muted">
            If {name} says yes, they pay less and other riders can join. You can
            ask once.
          </p>
          <button type="button" className="wide" disabled={busy} onClick={ask}>
            Ask {name}
          </button>
        </>
      )}
      {prompt?.status === 'PENDING' && (
        <div className="row">
          <p>Waiting for {name} to answer.</p>
          <TimeLeft seconds={secondsUntil(endsAt, now)} />
        </div>
      )}
      <p role="status">
        {prompt?.status === 'DECLINED' && `${name} said no. Nothing changes.`}
        {prompt?.status === 'EXPIRED' &&
          `${name} did not answer. Nothing changes.`}
      </p>
      <ErrorText>{error}</ErrorText>
    </section>
  );
}

/* ------------------------------------------------ riders for the free seats */

function FillSeats({ ride }: { ride: Ride }) {
  const { session, online, joins } = useDriver();
  const { data: open, error: loadError } = useLoad(
    async () => (online ? api.openRides() : []),
    { key: String(online), everyMs: 10_000 },
  );
  const { busy, error, run } = useAction();
  const now = useNow(serverClock.now);
  const waiting = invitable(open ?? [], ride);
  const invites = invitesFor(joins.requests, session.userId, ride.id);
  /** Which invite a waiting rider got: neither list says it. */
  const [sent, setSent] = useState<Record<number, number>>({});
  const isInvited = (waitingRideId: number) =>
    invites.some(
      (invite) =>
        invite.id === sent[waitingRideId] && invite.status === 'PENDING',
    );

  return (
    <section>
      <h2>{seatWords(ride.seats_free)} free on your ride</h2>
      {ride.seats_free > 0 && (
        <p className="muted">
          {online
            ? 'When a rider is going your way, we ask you if they can join.'
            : 'Go online, so riders going your way can ask to join.'}
        </p>
      )}
      <ErrorText>{error ?? loadError}</ErrorText>
      {ride.seats_free > 0 && waiting.length > 0 && (
        <>
          <h3>Waiting near you</h3>
          <ul className="list">
            {waiting.map((rider) => (
              <li key={rider.rideId}>
                <div className="row">
                  <strong>{kmWords(rider.distanceKm)} away</strong>
                  <button
                    type="button"
                    disabled={busy || isInvited(rider.rideId)}
                    onClick={() =>
                      void run(async () => {
                        const invite = await api.invite(ride.id, rider.rideId);
                        setSent((all) => ({
                          ...all,
                          [rider.rideId]: invite.id,
                        }));
                        await joins.poll();
                      })
                    }
                  >
                    {isInvited(rider.rideId) ? 'Invited' : 'Invite'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {invites.length > 0 && (
        <>
          <h3>Your invites</h3>
          <ul className="list">
            {invites.map((invite) => (
              <li key={invite.id}>
                <div className="row">
                  <span>
                    {inviteWords(invite)} · {formatTk(invite.quoted_fare_bdt)}
                  </span>
                  {invite.status === 'PENDING' && (
                    <TimeLeft seconds={secondsUntil(invite.expires_at, now)} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/* ----------------------------------------------- seats on the driver's way */

const HOW_LONG = [
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hour' },
  { value: 120, label: '2 hours' },
  { value: 240, label: '4 hours' },
];

function NewRouteOffer({ ride }: { ride: Ride | null }) {
  const { online, heartbeat } = useDriver();
  const { data: vehicles, error: loadError } = useLoad(api.vehicles);
  const shareable = vehicles && shareableVehicles(vehicles, ride);

  if (online && shareable && shareable.length > 0) {
    return (
      <RouteOfferForm vehicles={shareable} ride={ride} from={heartbeat.point} />
    );
  }
  return (
    <section>
      <h2>Going somewhere?</h2>
      <p className="muted">
        Riders on your way can ask to join. You decide who gets in.
      </p>
      <ErrorText>{loadError}</ErrorText>
      {shareable?.length === 0 && (
        <p>
          You need a car or a CNG. <Link href="/vehicles/">Your vehicles</Link>
        </p>
      )}
      {!online && (
        <Link className="button secondary" href="/">
          Go online first
        </Link>
      )}
    </section>
  );
}

interface FormProps {
  vehicles: Vehicle[];
  ride: Ride | null;
  from: { lat: number; lng: number } | null;
}

function RouteOfferForm({ vehicles, ride, from }: FormProps) {
  const { readRouteOffer } = useDriver();
  const [vehicleId, setVehicleId] = useState(vehicles[0].id);
  const [to, setTo] = useState<Place | null>(null);
  const [wanted, setWanted] = useState(1);
  const [minutes, setMinutes] = useState(60);
  const { busy, error, run } = useAction();
  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? vehicles[0];
  const choices = seatChoices(vehicle, ride);
  // Another vehicle, or a rider who just joined, may leave fewer seats than were chosen.
  const seats = Math.min(wanted, choices.length);

  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!from || !to) {
      return;
    }
    void run(async () => {
      try {
        await api.publishRoute({
          vehicleId: vehicle.id,
          fromLat: from.lat,
          fromLng: from.lng,
          toLat: to.lat,
          toLng: to.lng,
          seatsOffered: seats,
          validForMinutes: minutes,
        });
      } finally {
        await readRouteOffer(); // refused when one is open already: that one comes up then
      }
    });
  }

  return (
    <form className="offer-form" onSubmit={publish}>
      <div>
        <h2>{to ? `Going to ${to.label}` : 'Going somewhere?'}</h2>
        <p className="muted">
          Riders on your way can ask to join. You decide who gets in.
        </p>
      </div>
      <PlacePicker label="Where are you going?" onChange={setTo} />
      {vehicles.length > 1 && (
        <label>
          Vehicle
          <select
            value={vehicle.id}
            onChange={(e) => setVehicleId(Number(e.target.value))}
          >
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {vehicleWords(v.type)} {v.regNo}
              </option>
            ))}
          </select>
        </label>
      )}
      <Choices
        legend="Empty seats"
        look="boxes"
        options={choices.map((n) => ({ value: n, label: String(n) }))}
        value={seats}
        onChange={setWanted}
      />
      <Choices
        legend="Open for how long?"
        look="segments"
        options={HOW_LONG}
        value={minutes}
        onChange={setMinutes}
      />
      {!from && <p className="notice">Looking for your location…</p>}
      <ErrorText>{error}</ErrorText>
      <button
        type="submit"
        className="wide"
        disabled={busy || !to || !from || seats === 0}
      >
        Open my seats
      </button>
      {!to && <p className="muted hint">Choose where you are going first.</p>}
    </form>
  );
}

interface ChoicesProps {
  legend: string;
  look: 'boxes' | 'segments';
  options: { value: number; label: string }[];
  value: number;
  onChange: (value: number) => void;
}

/** One of a few, all in sight: quicker to tap than a list that opens. */
function Choices({ legend, look, options, value, onChange }: ChoicesProps) {
  return (
    <fieldset className={`choices ${look}`}>
      <legend>{legend}</legend>
      <div>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              className="sr-only"
              name={legend}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function OpenRouteOffer({ offer }: { offer: RouteOffer }) {
  const { readRouteOffer } = useDriver();
  const { busy, error, run } = useAction();
  const area = areaInSentence({ lat: offer.toLat, lng: offer.toLng });

  function stop() {
    void run(async () => {
      try {
        await api.withdrawRoute(offer.id);
      } finally {
        await readRouteOffer(); // refused when it is over already: then it goes too
      }
    });
  }

  return (
    <section>
      <div className="alert paid">
        <Icon name="check" />
        <div>
          <h2>Your seats are open</h2>
          <p>
            {seatWords(offer.seatsOffered)}
            {area && `, going ${area}`}, until {formatTime(offer.expiresAt)}
          </p>
        </div>
      </div>
      <p className="muted">
        When a rider asks to join, you have a few seconds to answer. Keep the
        app open.
      </p>
      <ErrorText>{error}</ErrorText>
      <button
        type="button"
        className="wide secondary"
        disabled={busy}
        onClick={stop}
      >
        Close my seats
      </button>
    </section>
  );
}
