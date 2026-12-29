'use client';

import { useEffect, useRef } from 'react';
import { useForm } from '@/hooks/useForm';
import {
  BREAKDOWN_REASONS,
  type BreakdownReason,
  breakdownNote,
  namesWords,
} from '@/lib/breakdown';
import { api } from '@/lib/client';
import { livePassengers, riderName } from '@/lib/rides';
import { breakdownForm, MAX } from '@/lib/schemas';
import type { Ride } from '@/lib/types';
import { useDriver } from './DriverProvider';
import type { ReportedBreakdown } from './Handovers';
import { Icon, type IconName } from './Icon';
import { Problem, TextField } from './TextField';
import { ErrorText } from './ui';

const ICONS: Record<BreakdownReason, IconName> = {
  'Flat tyre': 'tyre',
  'Engine trouble': 'wrench',
  'Road is flooded': 'water',
  Accident: 'warning',
  'Something else': 'info',
};

interface Props {
  ride: Ride;
  onReported: (breakdown: ReportedBreakdown) => void;
}

/** "Breakdown" on a ride, over the whole screen: another driver is asked to take the riders on. */
export function BreakdownForm({ ride, onReported }: Props) {
  const { heartbeat, refresh, clearNews } = useDriver();
  const { point } = heartbeat;
  const dialog = useRef<HTMLDialogElement>(null);
  const { field, values, submit, busy, error, setError } = useForm(
    breakdownForm,
    { reason: '', detail: '' },
  );
  const reason = field('reason');
  const riders = namesWords(livePassengers(ride).map(riderName));

  // Gone while open (the ride ended elsewhere): the page below must work again.
  useEffect(() => {
    const shown = dialog.current;
    return () => shown?.close();
  }, []);

  function show() {
    setError(null);
    dialog.current?.showModal();
  }

  async function report(what: BreakdownReason, detail: string) {
    if (!point) {
      return; // the button waits for the location
    }
    const handover = await api.reportBreakdown(
      ride.id,
      point,
      breakdownNote(what, detail),
    );
    onReported({ rideId: ride.id, told: handover.drivers_told ?? 0 });
    clearNews();
    dialog.current?.close();
    await refresh();
  }

  return (
    <>
      <button type="button" className="pill" onClick={show}>
        <Icon name="wrench" />
        Breakdown
      </button>
      <dialog ref={dialog} className="full" aria-labelledby="breakdown-title">
        <header className="topbar sub">
          <button
            type="button"
            className="back"
            aria-label="Back to the ride"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="back" />
          </button>
          <h1 id="breakdown-title">Report a problem</h1>
          <span className="back" />
        </header>
        <form
          className="problem"
          noValidate
          onSubmit={submit((typed) => report(typed.reason, typed.detail))}
        >
          <div>
            <h2>What happened?</h2>
            <p className="muted">
              We ask drivers near you to take {riders} on, so nobody is left
              waiting.
            </p>
          </div>
          <fieldset
            className="reasons"
            aria-describedby={reason.problem && `${reason.id}-problem`}
          >
            <legend className="sr-only">What happened?</legend>
            {BREAKDOWN_REASONS.map((one) => (
              <label key={one}>
                <input
                  type="radio"
                  className="sr-only"
                  name={reason.name}
                  checked={one === reason.value}
                  onChange={() => reason.onChange(one)}
                />
                <Icon name={ICONS[one]} />
                {one}
              </label>
            ))}
          </fieldset>
          <Problem field={reason} />
          {values.reason === 'Accident' && (
            <div className="alert" role="status">
              <Icon name="warning" />
              <div>
                <strong>Is anyone hurt?</strong>
                <p>
                  Call <a href="tel:999">999</a> first. The ride can wait.
                </p>
              </div>
            </div>
          )}
          <TextField
            label="Tell the next driver more (optional)"
            field={field('detail')}
            maxLength={MAX.breakdownDetail}
            placeholder="Near the petrol pump"
          />
          <div className="alert info">
            <Icon name="info" />
            <div>
              <strong>You are paid for the part you drove</strong>
              <p>Reporting a breakdown does not give you a strike.</p>
            </div>
          </div>
          <div className="send">
            {!point && <p className="notice">Looking for your location…</p>}
            <ErrorText>{error}</ErrorText>
            <button type="submit" className="wide" disabled={busy || !point}>
              {busy ? 'Sending…' : 'Send and find another driver'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
