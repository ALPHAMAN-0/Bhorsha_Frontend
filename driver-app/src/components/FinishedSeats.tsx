'use client';

import { type FormEvent, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { api } from '@/lib/client';
import { earnedTk, type FinishedSeat, newDuesTk } from '@/lib/finished';
import { formatTk } from '@/lib/rides';
import { Icon } from './Icon';
import { RateRider } from './RateRider';
import { ErrorText } from './ui';

interface Props {
  seats: FinishedSeat[];
  /** The ride is over: the page is about the money. Otherwise the ride goes on below. */
  isTripOver: boolean;
  onChange: (seat: FinishedSeat) => void;
  onDone: (seat: FinishedSeat) => void;
}

/** After a drop-off: the cash to take, what the driver earned, and the rating. */
export function FinishedSeats({ seats, isTripOver, onChange, onDone }: Props) {
  return (
    <>
      {isTripOver && seats.length > 0 && (
        <div className="trip-done">
          <span>
            <Icon name="check" />
          </span>
          <h2>Trip complete</h2>
        </div>
      )}
      {seats.map((seat) => (
        <section
          key={seat.passengerId}
          className={isTripOver ? 'receipt' : 'card strong'}
        >
          {(!isTripOver || seats.length > 1) && (
            <h3>{seat.rider} is dropped off</h3>
          )}
          {isTripOver ? <Receipt seat={seat} /> : <CashToTake seat={seat} />}
          {seat.changeTk === undefined ? (
            seat.cashTk >= SMALLEST_COIN_TK && (
              <OwedChange seat={seat} onChange={onChange} />
            )
          ) : (
            <p>
              {formatTk(seat.changeTk)} change went to {seat.rider}&apos;s
              Bhorsha Ride credit. You owe it to Bhorsha Ride instead.
            </p>
          )}
          <RateRider
            rideId={seat.rideId}
            riderId={seat.riderId}
            rider={seat.rider}
            onRated={() => onDone(seat)}
            onSkip={() => onDone(seat)}
          />
        </section>
      ))}
    </>
  );
}

/** What the trip brought, how it was paid, and the cash to take. */
function Receipt({ seat }: { seat: FinishedSeat }) {
  const earned = earnedTk(seat);
  const dues = newDuesTk(seat);
  const hasCash = seat.cashTk >= SMALLEST_COIN_TK;
  const rows: [string, string][] = [['Fare', formatTk(seat.fareTk)]];
  if (seat.commissionTk !== undefined) {
    rows.push(['Commission', `– ${formatTk(seat.commissionTk)}`]);
  }
  if (seat.jamTk > 0) {
    rows.push(['Traffic jam, from Bhorsha Ride', `+ ${formatTk(seat.jamTk)}`]);
  }
  if (seat.bkashTk > 0) {
    rows.push(['Paid by bKash', formatTk(seat.bkashTk)]);
  }
  if (seat.creditTk > 0) {
    rows.push(['Paid with ride credit', formatTk(seat.creditTk)]);
  }
  if (seat.feesTk > 0) {
    rows.push(['Old fee to collect', formatTk(seat.feesTk)]);
  }
  return (
    <>
      <p className="earned">
        {earned === null ? 'Fare' : 'You earned'}
        <strong>{formatTk(earned ?? seat.fareTk)}</strong>
      </p>
      <dl className="rows">
        {rows.map(([name, amount]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{amount}</dd>
          </div>
        ))}
      </dl>
      <div className={hasCash ? 'alert cash' : 'alert paid'} role="status">
        <Icon name={hasCash ? 'warning' : 'check'} />
        <div>
          <strong>
            {hasCash
              ? `Collect ${formatTk(seat.cashTk)} in cash`
              : 'No cash to take'}
          </strong>
          {dues !== null && dues > 0 && (
            <p>{formatTk(dues)} is added to what you owe Bhorsha Ride.</p>
          )}
        </div>
      </div>
    </>
  );
}

/** A ride that broke down before it got going costs almost nothing: nobody can hand over Tk 0.01. */
const SMALLEST_COIN_TK = 1;

export function CashToTake({ seat }: { seat: FinishedSeat }) {
  const parts = [
    `Fare ${formatTk(seat.fareTk)}`,
    seat.bkashTk > 0 && `paid by bKash ${formatTk(seat.bkashTk)}`,
    seat.creditTk > 0 && `credit used ${formatTk(seat.creditTk)}`,
    seat.feesTk > 0 && `old fee ${formatTk(seat.feesTk)}`,
  ].filter(Boolean);
  return (
    <>
      <p className="big" role="status">
        {seat.cashTk >= SMALLEST_COIN_TK
          ? `Take ${formatTk(seat.cashTk)} cash`
          : 'No cash to take'}
      </p>
      <p className="muted">{parts.join(' · ')}</p>
      {seat.jamTk > 0 && (
        <p>
          Bhorsha Ride pays you {formatTk(seat.jamTk)} more for the traffic jam.
        </p>
      )}
    </>
  );
}

function OwedChange({
  seat,
  onChange,
}: {
  seat: FinishedSeat;
  onChange: (seat: FinishedSeat) => void;
}) {
  const [amount, setAmount] = useState('');
  const { busy, error, run } = useAction();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const { changeTk } = await api.recordChange(
        seat.rideId,
        seat.passengerId,
        Number(amount),
      );
      onChange({ ...seat, changeTk });
    });
  }

  return (
    <details>
      <summary>No change to give back?</summary>
      <form className="stack" onSubmit={save}>
        <label>
          How much do you still owe {seat.rider}? (Tk)
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <p className="muted">
          {seat.rider} gets it as credit for a next ride, and you pay it to
          Bhorsha Ride.
        </p>
        <ErrorText>{error}</ErrorText>
        <button type="submit" className="secondary" disabled={busy}>
          Save change
        </button>
      </form>
    </details>
  );
}
