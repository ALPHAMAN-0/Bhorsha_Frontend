'use client';

import { useMutation } from '@tanstack/react-query';
import { Phone, Share2, Siren } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button, buttonClass } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ApiError } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { currentPosition, withinMs, type LatLng } from '@/lib/geo';
import { sendRideSos, sendSos, type SosAlert } from '../api';

/** An SOS waits this long for the phone's position. Then it goes out without one. */
export const POSITION_WAIT_MS = 3_000;

/**
 * Emergency button. Tells the safety team and texts the sender's emergency contact a live-tracking
 * link, with the device location when the browser allows it; about a ride when `rideId` is given.
 */
export function SosButton({ rideId, size = 'sm' }: { rideId?: number; size?: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false);
  // Read as soon as the dialog opens, so that the position is usually there when the SOS is sent.
  const early = useRef<Promise<LatLng | null>>(Promise.resolve(null));
  const sos = useMutation({
    mutationFn: async () => {
      const position =
        (await withinMs(currentPosition(), POSITION_WAIT_MS)) ?? (await withinMs(early.current, 0)) ?? {};
      return rideId ? sendRideSos(rideId, position) : sendSos(position);
    },
  });

  function ask() {
    early.current = currentPosition();
    setOpen(true);
  }

  function close() {
    setOpen(false);
    sos.reset();
  }

  return (
    <>
      <Button variant="danger" size={size} onClick={ask}>
        <Siren className="size-4" aria-hidden />
        SOS
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={sos.isSuccess ? 'SOS sent' : rideId ? `Send an SOS about ride #${rideId}?` : 'Send an SOS?'}
        footer={
          sos.isSuccess ? (
            <Button onClick={close}>Close</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={close} disabled={sos.isPending}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => sos.mutate()} loading={sos.isPending}>
                Send SOS now
              </Button>
            </>
          )
        }
      >
        {/* First, before and after sending: nothing here is faster than a call. */}
        <a href="tel:999" className={buttonClass('danger', 'md', 'w-full')}>
          <Phone className="size-4" aria-hidden />
          In danger now? Call 999
        </a>
        {sos.isSuccess ? (
          <SosResult alert={sos.data} />
        ) : (
          <>
            <p className="text-sm text-slate-600">
              Bhorsha Ride&apos;s safety team gets your location{rideId ? ' and this ride' : ''} at once, and your emergency
              contact gets a text message with a link to follow you. Your browser may ask to share the location.
            </p>
            {sos.error instanceof ApiError && sos.error.status === 429 ? (
              // The limit on repeats: the alerts before this one did go out.
              <Alert tone="warning" title="Help has already been told">
                {sos.error.message}
              </Alert>
            ) : (
              <ErrorAlert error={sos.error} title="Your SOS was not sent" />
            )}
          </>
        )}
      </Dialog>
    </>
  );
}

function SosResult({ alert }: { alert: SosAlert }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: 'Follow me on Bhorsha Ride', url: alert.tracking_url });
      else {
        await navigator.clipboard.writeText(alert.tracking_url);
        setCopied(true);
      }
    } catch {
      // The person closed the share sheet.
    }
  }

  return (
    <>
      <Alert tone="success" title="The safety team has your alert">
        Sent at {formatDateTime(alert.sent_at)}
        {alert.lat !== null ? ' with your location.' : '. Your location was not available, so tell them where you are if they call.'}
      </Alert>
      {alert.sms.status === 'SENT' ? (
        <Alert tone="success" title="Your emergency contact was texted">
          {alert.sms.to} got a link that shows where you are.
        </Alert>
      ) : (
        <Alert tone="warning" title="No text message went out">
          {alert.sms.status === 'NO_CONTACT' ? (
            <>
              You have no emergency contact yet.{' '}
              <Link href="/account" className="font-medium underline underline-offset-2">
                Add one
              </Link>{' '}
              for next time, and share the link below yourself now.
            </>
          ) : (
            `The message to ${alert.sms.to} failed. Share the link below yourself now.`
          )}
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => void share()}>
          <Share2 className="size-4" aria-hidden />
          {copied ? 'Link copied' : 'Share my live location'}
        </Button>
        <span className="text-xs text-slate-500">Works until {formatDateTime(alert.tracking_expires_at)}</span>
      </div>
    </>
  );
}
