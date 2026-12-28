'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { api } from '@/lib/client';
import { dropOff, type FinishedSeat } from '@/lib/finished';
import { areaWords } from '@/lib/places';
import {
  formatTk,
  initials,
  isAloneOnBoard,
  isBrokenDown,
  isWaitingAtPickup,
  livePassengers,
  mapLink,
  passengerWords,
  riderName,
  riderStars,
  seatWords,
} from '@/lib/rides';
import type { Passenger, Ride } from '@/lib/types';
import { useDriver } from './DriverProvider';
import { Icon } from './Icon';
import { NoShowButton, PinForm } from './PickupPin';
import { ErrorText } from './ui';

interface ItemProps {
  ride: Ride;
  passenger: Passenger;
  busy: boolean;
  /** Why the last tap on this passenger's buttons was refused. */
  error: string | null;
  /** Resolves to false when the API refused. */
  act: (action: () => Promise<unknown>, done?: string) => Promise<boolean>;
  onDropped: (seat: FinishedSeat) => void;
  /** The stops of every rider are in one list above, so not here again. */
  isListed: boolean;
  /** The next stop is this rider's. */
  isNext: boolean;
  /** Between the rider and the button: what else the driver can do at this stop. */
  children: ReactNode;
}

/** One rider: who they are, where they go, and the driver's next step with them. */
export function PassengerItem({
  ride,
  passenger,
  busy,
  error,
  act,
  onDropped,
  isListed,
  isNext,
  children,
}: ItemProps) {
  const { chats } = useDriver();
  const isLive = livePassengers(ride).includes(passenger);
  const unread = chats.unreadOf(passenger.rider_id);
  const name = riderName(passenger);
  const isOnBoard = passenger.status === 'PICKED_UP' && !isBrokenDown(ride);
  const alone = isAloneOnBoard(ride) && isOnBoard;
  const said = chats.messagesOf(passenger.rider_id).at(-1);
  const isHere = isWaitingAtPickup(passenger) && !isBrokenDown(ride);
  /** Where they wait matters until they are on board; later, only what is new. */
  const showsSaid =
    isLive &&
    said?.from === 'RIDER' &&
    (passenger.status === 'CONFIRMED' || unread > 0);

  const chatButton = (
    <Link
      href={`/chat/?rider=${passenger.rider_id}`}
      className={alone ? 'button pill' : 'button chat-button'}
      aria-label={
        unread > 0 ? `Message ${name}, ${unread} new` : `Message ${name}`
      }
    >
      <Icon name="chat" />
      {alone && 'Message'}
      {unread > 0 && (
        <span className="count" aria-hidden="true">
          {unread}
        </span>
      )}
    </Link>
  );
  const news = showsSaid && (
    <p className="said">
      <strong>{said.text}</strong>
      <span>Message from {name}</span>
    </p>
  );
  const dropOffButton = (
    <>
      <button
        type="button"
        className={isListed && !isNext ? 'wide secondary' : 'wide'}
        disabled={busy}
        onClick={() =>
          void act(async () =>
            onDropped(await dropOff(api, ride.id, passenger)),
          )
        }
      >
        {alone ? 'End trip' : `Drop off ${name}`}
      </button>
      <ErrorText>{error}</ErrorText>
    </>
  );

  if (alone) {
    return (
      <li>
        <DropStop passenger={passenger} />
        {news}
        <div className="pills">
          {chatButton}
          {children}
        </div>
        {dropOffButton}
      </li>
    );
  }
  return (
    <li>
      <div className="rider">
        <span className="avatar" aria-hidden="true">
          {initials(name)}
        </span>
        <div className="doc-text">
          <strong>{name}</strong>
          <span>
            {riderStars(passenger)}
            {passenger.fare_bdt !== undefined &&
              ` · ${formatTk(passenger.fare_bdt)}`}
            {` · ${seatWords(passenger.seats).replace(' ', '\u00a0')}`}
          </span>
          {(!isLive || livePassengers(ride).length > 1) && (
            <span className={isLive ? 'badge online' : 'badge'}>
              {passengerWords(passenger)}
            </span>
          )}
        </div>
        {isLive && chatButton}
      </div>
      {news}
      {isOnBoard && !isListed && <DropStop passenger={passenger} />}
      {isLive && !isHere && !isOnBoard && !isListed && (
        <Stops passenger={passenger} />
      )}
      {children}

      {isHere && (
        <>
          <PinForm
            name={name}
            label={
              ride.status === 'IN_PROGRESS' ? `Pick up ${name}` : 'Start trip'
            }
            busy={busy}
            error={error}
            onPin={(pin) =>
              act(
                () => api.pickup(ride.id, passenger.id, pin),
                `${name} is on board.`,
              )
            }
          />
          <NoShowButton
            name={name}
            arrivedAt={passenger.arrived_at as string}
            busy={busy}
            onNoShow={() =>
              void act(
                () => api.noShow(ride.id, passenger.id),
                `${name} is marked as not there.`,
              )
            }
          />
          {!isListed && <Stops passenger={passenger} />}
        </>
      )}

      {isOnBoard && dropOffButton}
    </li>
  );
}

/** From where to where, each with a map for the way there. */
function Stops({ passenger }: { passenger: Passenger }) {
  const { pickup, drop, origin, destination } = passenger;
  if (!pickup || !drop) {
    return null;
  }
  return (
    <ul className="ask-stops">
      <li>
        <strong>{origin ?? areaWords(pickup) ?? 'Pickup'}</strong>
        <span>
          Pickup ·{' '}
          <a href={mapLink(pickup)} target="_blank" rel="noreferrer">
            Map<span className="sr-only"> of the pickup</span>
          </a>
        </span>
      </li>
      <li>
        <strong>{destination ?? areaWords(drop) ?? 'Drop-off'}</strong>
        <span>
          Drop-off ·{' '}
          <a href={mapLink(drop)} target="_blank" rel="noreferrer">
            Map<span className="sr-only"> of the drop-off</span>
          </a>
        </span>
      </li>
    </ul>
  );
}

/** Where the rider gets out, with a map of the place. */
function DropStop({ passenger }: { passenger: Passenger }) {
  const { drop, destination } = passenger;
  if (!drop) {
    return null;
  }
  return (
    <a
      className="drop-stop"
      href={mapLink(drop)}
      target="_blank"
      rel="noreferrer"
    >
      <span className="tile">
        <Icon name="pin" />
      </span>
      <span className="doc-text">
        <strong>{destination ?? areaWords(drop) ?? 'See the map'}</strong>
        <span>Drop-off for {riderName(passenger)}</span>
      </span>
      <Icon name="next" />
    </a>
  );
}
