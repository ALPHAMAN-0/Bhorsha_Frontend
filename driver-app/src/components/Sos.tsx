'use client';

import { useEffect, useRef, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { api } from '@/lib/client';
import type { SosAnswer } from '@/lib/types';
import { useDriver } from './DriverProvider';
import { Icon } from './Icon';
import { SosSent } from './SosSent';
import { ErrorText } from './ui';

/** Help in two taps on every page: call 999, or text the emergency contact a live link. */
export function Sos() {
  const { ride, heartbeat, wantLocation } = useDriver();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<SosAnswer | null>(null);
  const { busy, error, setError, run } = useAction();

  useEffect(() => (open ? wantLocation() : undefined), [open, wantLocation]);

  const close = () => dialog.current?.close();

  function show() {
    setSent(null);
    setError(null);
    setOpen(true);
    dialog.current?.showModal();
  }

  return (
    <>
      <button type="button" className="danger sos" onClick={show}>
        SOS
      </button>
      <dialog
        ref={dialog}
        className={sent ? 'full' : undefined}
        aria-labelledby="sos-title"
        onClose={() => {
          setOpen(false);
          setSent(null);
        }}
      >
        {sent ? (
          <SosSent answer={sent} point={heartbeat.point} onClose={close} />
        ) : (
          <>
            <h2 id="sos-title">Do you need help?</h2>
            <a className="button danger" href="tel:999">
              <Icon name="phone" />
              Call 999
            </a>
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() =>
                void run(async () =>
                  setSent(await api.sos(heartbeat.point, ride?.id ?? null)),
                )
              }
            >
              {busy ? 'Sending…' : 'Send SOS'}
            </button>
            <p className="muted">
              SOS tells the Bhorsha Ride team, and texts your emergency contact
              a link to follow you live.
            </p>
            <ErrorText>{error}</ErrorText>
            <button type="button" className="secondary" onClick={close}>
              Close
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
