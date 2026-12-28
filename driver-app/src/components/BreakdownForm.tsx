'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import {
  BREAKDOWN_REASONS,
  type BreakdownReason,
  breakdownNote,
  namesWords,
} from '@/lib/breakdown';
import { api } from '@/lib/client';
import { livePassengers, riderName } from '@/lib/rides';
import type { Ride } from '@/lib/types';
import { useDriver } from './DriverProvider';
import type { ReportedBreakdown } from './Handovers';
import { Icon, type IconName } from './Icon';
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
  const [reason, setReason] = useState<BreakdownReason | null>(null);
  const [detail, setDetail] = useState('');
  const { busy, error, setError, run } = useAction();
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

  function report(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!point || !reason) {
      return;
    }
    void run(async () => {
      const handover = await api.reportBreakdown(
        ride.id,
        point,
        breakdownNote(reason, detail),
      );
      onReported({ rideId: ride.id, told: handover.drivers_told ?? 0 });
      clearNews();
      dialog.current?.close();
      await refresh();
    });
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
        <form className="problem" onSubmit={report}>
          <div>
            <h2>What happened?</h2>
            <p className="muted">
              We ask drivers near you to take {riders} on, so nobody is left
              waiting.
            </p>
          </div>
          <fieldset className="reasons">
            <legend className="sr-only">What happened?</legend>
            {BREAKDOWN_REASONS.map((one) => (
              <label key={one}>
                <input
                  type="radio"
                  className="sr-only"
                  name="reason"
                  checked={one === reason}
                  onChange={() => setReason(one)}
                />
                <Icon name={ICONS[one]} />
                {one}
              </label>
            ))}
          </fieldset>
          {reason === 'Accident' && (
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
          <label>
            Tell the next driver more (optional)
            <input
              maxLength={160}
              placeholder="Near the petrol pump"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
            />
          </label>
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
            <button
              type="submit"
              className="wide"
              disabled={busy || !point || !reason}
            >
              {busy ? 'Sending…' : 'Send and find another driver'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
