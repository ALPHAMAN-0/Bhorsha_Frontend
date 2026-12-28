'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { api } from '@/lib/client';
import type { FinishedSeat } from '@/lib/finished';
import { areaInSentence, distanceKm, kmWords } from '@/lib/places';
import {
  canAskToShare,
  canCancel,
  canReportBreakdown,
  formatTk,
  hasManyRiders,
  isAloneOnBoard,
  isBrokenDown,
  livePassengers,
  mapLink,
  nextPickup,
  riderName,
  rideTotalTk,
  rideWords,
  seatsTakenWords,
  seatWords,
  stopFirst,
  stopsOf,
  takesJoinRequests,
  tripProgress,
  vehicleWords,
  type Stop,
} from '@/lib/rides';
import type { Passenger, Point, Ride } from '@/lib/types';
import { useDriver } from './DriverProvider';
import { BreakdownForm } from './BreakdownForm';
import type { ReportedBreakdown, TakenOver } from './Handovers';
import { PassengerItem } from './PassengerItem';
import { SharedStops } from './SharedStops';
import { ConfirmButton, ErrorText } from './ui';

interface Props {
  ride: Ride;
  /** Where the driver is. */
  point: Point | null;
  /** Set when this driver took the ride over from one whose vehicle broke down. */
  taken: TakenOver | null;
  onDropped: (seat: FinishedSeat) => void;
  onBrokenDown: (breakdown: ReportedBreakdown) => void;
}

/** Where on the card the driver tapped: a passenger's id, or one of the ride's own buttons. */
type Spot = number | 'arrive' | 'cancel';

/** The ride the driver is running: arrive, take the PIN, drop off. */
export function ActiveRide({
  ride,
  point,
  taken,
  onDropped,
  onBrokenDown,
}: Props) {
  const { refresh, say, clearNews } = useDriver();
  const { busy, error, run } = useAction();
  const [tapped, setTapped] = useState<Spot>('arrive');
  const pickup = nextPickup(ride);
  const stops = taken ? [] : stopsOf(ride);
  const stop = stops[0] ?? null;
  const isListed = hasManyRiders(ride) && stops.length > 0;
  const riders = stopFirst(ride);
  const alone = isAloneOnBoard(ride);
  const breakdown = canReportBreakdown(ride) && (
    <BreakdownForm ride={ride} onReported={onBrokenDown} />
  );
  /** A refusal shows where the driver tapped: the top of the card may be scrolled out of sight. */
  const errorAt = (spot: Spot) => (spot === tapped ? error : null);

  /** Shows the ride as it is after the action, before the buttons work again. */
  async function act(
    spot: Spot,
    action: () => Promise<unknown>,
    done?: string,
  ) {
    clearNews();
    setTapped(spot);
    const ok = await run(async () => {
      await action();
      await refresh();
    });
    if (ok && done) {
      say(done);
    }
    return ok;
  }

  const item = (passenger: Passenger) => (
    <PassengerItem
      key={passenger.id}
      ride={ride}
      passenger={passenger}
      busy={busy}
      error={errorAt(passenger.id)}
      act={(action, done) => act(passenger.id, action, done)}
      onDropped={onDropped}
      isListed={isListed}
      isNext={passenger === stop?.passenger}
    >
      {alone && passenger.status === 'PICKED_UP' && breakdown}
      {passenger === pickup && (
        <>
          <button
            type="button"
            className="wide"
            disabled={busy}
            onClick={() => void act('arrive', () => api.arrive(ride.id))}
          >
            I have arrived
            <span className="sr-only"> for {riderName(passenger)}</span>
          </button>
          <ErrorText>{errorAt('arrive')}</ErrorText>
        </>
      )}
    </PassengerItem>
  );

  return (
    <section className="ride">
      <TripHead ride={ride} stop={stop} point={point} />
      {taken && !isBrokenDown(ride) && <WhereRidersWait taken={taken} />}

      {isListed ? (
        <>
          {/* What to do now comes before the list, within reach while driving. */}
          <ul className="riders">{riders.slice(0, 1).map(item)}</ul>
          <SharedStops stops={stops} totalTk={rideTotalTk(ride)} />
          <ul className="riders">{riders.slice(1).map(item)}</ul>
        </>
      ) : (
        <ul className="riders">{riders.map(item)}</ul>
      )}

      {(takesJoinRequests(ride) || canAskToShare(ride)) && (
        <Link className="button secondary" href="/share/">
          {ride.is_shared
            ? `Fill ${seatWords(ride.seats_free)}`
            : 'Ask to share this ride'}
        </Link>
      )}
      {!alone && breakdown}
      {canCancel(ride) && (
        <ConfirmButton
          question={
            livePassengers(ride).length > 1
              ? 'Cancel this ride for every rider on it?'
              : 'Cancel this ride?'
          }
          yes="Yes, cancel"
          no="No, keep it"
          disabled={busy}
          onConfirm={() =>
            void act('cancel', () => api.cancel(ride.id), 'Ride cancelled.')
          }
        >
          Cancel ride
        </ConfirmButton>
      )}
      <ErrorText>{errorAt('cancel')}</ErrorText>
    </section>
  );
}

interface HeadProps {
  ride: Ride;
  stop: Stop | null;
  point: Point | null;
}

/** What to do now and how far it is. With one rider on board: how far the trip has come. */
function TripHead({ ride, stop, point }: HeadProps) {
  const awayKm =
    point && stop && !stop.isHere ? distanceKm(point, stop.point) : null;
  if (stop && hasManyRiders(ride)) {
    const where = stop.isHere
      ? `You are at ${riderName(stop.passenger)}’s pickup`
      : awayKm !== null && `Next stop ${kmWords(awayKm)} in a straight line`;
    return (
      <div className="trip-head">
        <div className="row">
          <h2>Shared ride</h2>
          <span className="badge brand">{seatsTakenWords(ride)}</span>
        </div>
        <p className="muted">
          {[where, `Ride ${ride.id}`].filter(Boolean).join(' · ')}
        </p>
      </div>
    );
  }
  const isDrop = stop?.kind === 'drop';
  const progress = isDrop ? tripProgress(point, stop.passenger) : null;
  const fare = isAloneOnBoard(ride) ? stop?.passenger.fare_bdt : undefined;
  const facts = [
    awayKm !== null &&
      (isDrop
        ? 'In a straight line'
        : `${kmWords(awayKm)} to ${riderName(stop!.passenger)}’s pickup in a straight line`),
    `Ride ${ride.id}`,
    vehicleWords(ride.vehicle_type),
    ride.is_shared && 'shared',
  ];
  return (
    <div className="trip-head">
      <div className="row">
        <h2>
          {isDrop && awayKm !== null
            ? `${kmWords(awayKm)} left`
            : isBrokenDown(ride)
              ? 'Your riders' // the card above says what happens now
              : rideWords(ride.status)}
        </h2>
        {fare !== undefined && <strong>{formatTk(fare)}</strong>}
      </div>
      <p className="muted">{facts.filter(Boolean).join(' · ')}</p>
      {progress !== null && (
        <progress value={progress} aria-label="How far the trip has come" />
      )}
    </div>
  );
}

function WhereRidersWait({ taken }: { taken: TakenOver }) {
  const area = areaInSentence(taken.point);
  return (
    <p className="notice">
      The riders wait where their vehicle broke down
      {area && `, ${area}`}.{' '}
      <a href={mapLink(taken.point)} target="_blank" rel="noreferrer">
        Map
      </a>
      {taken.note && ` The driver says: “${taken.note}”`}
    </p>
  );
}
