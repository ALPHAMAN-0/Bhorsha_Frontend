'use client';

import { CircleCheck, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { buttonClass } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { TextLink } from '@/components/ui/text-link';
import { useEmergencyContact, useSession } from '@/features/identity/hooks';
import { SosProblem, SosResult } from '@/features/safety/components/sos-result';
import { useSos } from '@/features/safety/use-sos';
import { useMyRides } from '@/features/trips/hooks';
import { isRideLiveForRider } from '@/features/trips/types';
import { positiveInt } from '@/lib/query-params';
import { useOnLeave } from '@/lib/use-on-leave';

/** So long, a finger is not there by accident. */
const HOLD_MS = 1000;
const RADIUS = 52;
const ROUND = 2 * Math.PI * RADIUS;

/** R11 SOS: hold the button for 1 second. Letting go earlier sends nothing. */
export function RiderSos() {
  const asked = positiveInt(useSearchParams().get('rideId'));
  const { data: user } = useSession();
  const live = useMyRides(1, 10, false).data?.items.find((ride) => user && isRideLiveForRider(ride, user.id));
  // During a ride it is about that ride, so the link follows the vehicle.
  const sos = useSos(live?.id ?? asked);
  const { prepare, mutate, isPending, data: alert } = sos;
  const [progress, setProgress] = useState(0);
  const hold = useRef<ReturnType<typeof setInterval> | null>(null);

  function letGo() {
    if (hold.current) clearInterval(hold.current);
    hold.current = null;
    setProgress(0);
  }

  // The browser asks to share the location now, and not only when the SOS goes out.
  useEffect(() => prepare(), [prepare]);

  useOnLeave(() => {
    letGo();
    // The answer to an old SOS must not look like help in a new emergency. One that is still on its way keeps its answer.
    if (!isPending) sos.reset();
  });

  function press() {
    if (isPending || hold.current) return;
    const start = Date.now();
    hold.current = setInterval(() => {
      const done = (Date.now() - start) / HOLD_MS;
      if (done < 1) {
        setProgress(done);
        return;
      }
      letGo();
      mutate();
    }, 50);
  }

  const title = alert ? 'SOS sent' : isPending ? 'Sending your SOS' : 'Send an SOS';

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title={title} description={alert ? undefined : 'Hold the red button for 1 second. Let go before that, and nothing is sent.'} />

      {/* First, before and after sending: nothing here is faster than a call. */}
      <a href="tel:999" className={buttonClass('danger', 'lg', 'w-full')}>
        <Phone className="size-5" aria-hidden />
        In danger now? Call 999
      </a>

      <Card>
        <CardBody className="space-y-4 py-8">
          {alert ? (
            <>
              <CircleCheck className="mx-auto size-16 text-good" aria-hidden />
              <SosResult alert={alert} />
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={isPending}
                aria-label={isPending ? 'Sending your SOS' : 'Hold for 1 second to send an SOS'}
                aria-describedby="without-holding"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture?.(event.pointerId);
                  press();
                }}
                onPointerUp={letGo}
                onPointerCancel={letGo}
                onContextMenu={(event) => event.preventDefault()}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  if (!event.repeat) press();
                }}
                onKeyUp={letGo}
                onBlur={letGo}
                className="relative mx-auto grid size-64 touch-none place-items-center rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-danger-solid disabled:opacity-70 sm:size-72"
              >
                <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" aria-hidden>
                  <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="5" className="stroke-danger-pale" />
                  <circle
                    cx="60"
                    cy="60"
                    r={RADIUS}
                    fill="none"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={ROUND}
                    strokeDashoffset={ROUND * (1 - progress)}
                    className={progress > 0 ? 'stroke-danger-solid' : 'stroke-transparent'}
                  />
                </svg>
                <span className="grid size-52 place-items-center rounded-full bg-danger-solid text-white shadow-float sm:size-60">
                  <span className="flex flex-col items-center gap-1 px-6">
                    <strong className="text-6xl font-extrabold tracking-wide">SOS</strong>
                    <span className="text-body font-semibold" aria-live="polite">
                      {isPending ? 'Sending' : progress > 0 ? 'Keep holding' : 'Hold for 1 second'}
                    </span>
                  </span>
                </span>
              </button>
              <p id="without-holding" className="text-center text-note text-muted">
                You cannot hold it? Press SOS at the top of the page: it asks once, and then sends.
              </p>
              <SosProblem error={sos.error} />
            </>
          )}
        </CardBody>
      </Card>

      {!alert && <WhoGetsIt rideId={live?.id} />}
    </div>
  );
}

function WhoGetsIt({ rideId }: { rideId: number | undefined }) {
  const contact = useEmergencyContact();
  return (
    <Card>
      <CardHeader title="Who gets it" />
      <CardBody>
        <ul className="space-y-3">
          <Receiver icon={<ShieldCheck className="size-5" aria-hidden />} name="The safety team of Bhorsha Ride">
            Your location{rideId ? ` and ride #${rideId}` : ''}, at once.
          </Receiver>
          <Receiver icon={<UserRound className="size-5" aria-hidden />} name={contact.data ? contact.data.name : 'Your emergency contact'}>
            {contact.isPending ? (
              'A text message with a link that shows where you are.'
            ) : contact.data ? (
              `${contact.data.relation ? `${contact.data.relation}. ` : ''}A text message with a link that shows where you are, for 2 hours.`
            ) : contact.isError ? (
              'We could not check whether you have one.'
            ) : (
              <>
                Nobody yet. <TextLink href="/rider/safety">Add someone</TextLink>
              </>
            )}
          </Receiver>
        </ul>
        <p className="mt-4 text-note text-muted">We do not call the police for you. In danger, call 999 yourself first.</p>
      </CardBody>
    </Card>
  );
}

function Receiver({ icon, name, children }: { icon: ReactNode; name: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-pale text-brand">{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{name}</span>
        <span className="block text-note text-muted">{children}</span>
      </span>
    </li>
  );
}
