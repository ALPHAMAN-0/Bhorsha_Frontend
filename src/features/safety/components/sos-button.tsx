'use client';

import { Phone, Siren } from 'lucide-react';
import { useState } from 'react';
import { Button, buttonClass } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useSos } from '../use-sos';
import { SosProblem, SosResult } from './sos-result';

/**
 * Emergency button. Tells the safety team and texts the sender's emergency contact a live-tracking
 * link, with the device location when the browser allows it; about a ride when `rideId` is given.
 */
export function SosButton({ rideId, size = 'sm' }: { rideId?: number; size?: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false);
  const sos = useSos(rideId);

  function ask() {
    sos.prepare();
    setOpen(true);
  }

  function close() {
    setOpen(false);
    sos.reset();
  }

  return (
    <>
      <Button variant="danger" size={size} onClick={ask}>
        {/* On the narrowest phones the word alone, so that the way out stays on the screen. */}
        <Siren className="size-4 max-[359px]:hidden" aria-hidden />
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
        {sos.data ? (
          <SosResult alert={sos.data} />
        ) : (
          <>
            <p className="text-sm text-muted">
              Bhorsha Ride&apos;s safety team gets your location{rideId ? ' and this ride' : ''} at once, and your emergency
              contact gets a text message with a link to follow you. Your browser may ask to share the location.
            </p>
            <SosProblem error={sos.error} />
          </>
        )}
      </Dialog>
    </>
  );
}
