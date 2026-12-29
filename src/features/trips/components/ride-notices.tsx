'use client';

import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/feedback';
import { formatTk } from '@/lib/format';
import { clock, useSecondsUntil } from '@/lib/use-seconds-until';
import { useAnswerSharePrompt, useHandover, useRetryDispatch, useSharePrompt } from '../hooks';
import type { PassengerView, RideView } from '../types';

/** The driver may leave this long after arriving (README §11, the no-show rule). */
const NO_SHOW_MS = 5 * 60_000;

/** Before a driver accepts: where the search stands, and a way to start it again. */
export function SearchNotice({ ride }: { ride: RideView }) {
  const retry = useRetryDispatch(ride.id);
  if (ride.dispatch_status === 'NO_DRIVERS') {
    return (
      <Alert tone="warning" title="No driver took this ride yet">
        <p>Everyone nearby is busy or said no. Your fare stays locked if you ask again.</p>
        <Button size="sm" className="mt-2" loading={retry.isPending} onClick={() => retry.mutate()}>
          Ask drivers again
        </Button>
        <ErrorAlert error={retry.error} title="The search did not start" className="mt-2" />
      </Alert>
    );
  }
  return (
    <Alert title={<Spinner className="text-info" label={ride.dispatch_status === 'SEARCHING' ? 'Asking the drivers near you' : 'Waiting for a driver to take your ride'} />}>
      You can close this page: the search goes on. Cancelling is free until a driver accepts.
    </Alert>
  );
}

/** The driver is at the pickup and waits 5 minutes. */
export function ArrivedNotice({ seat }: { seat: PassengerView }) {
  const seconds = useSecondsUntil(seat.arrived_at ? Date.parse(seat.arrived_at) + NO_SHOW_MS : null);
  return (
    <Alert tone="warning" title="Your driver is at the pickup">
      {seconds > 0 ? `They wait for you for another ${clock(seconds)}.` : 'Please go to the vehicle now, or the driver may leave.'}
    </Alert>
  );
}

/** The vehicle broke down and another driver is wanted (FR-HO). */
export function HandoverNotice({ rideId }: { rideId: number }) {
  const handover = useHandover(rideId);
  const seconds = useSecondsUntil(handover.data?.deadline);
  return (
    <Alert tone="warning" title="Your driver's vehicle broke down">
      We are asking another driver to take you on from where you are, for the same fare.
      {seconds > 0 && ` If nobody can within ${clock(seconds)}, the ride ends there and you pay only for the part you rode.`}
    </Alert>
  );
}

/**
 * The driver asks to open a solo ride for sharing. One question, 60 seconds, and no is free.
 * Stays after a yes, when the ride is shared, to say what the fare is now.
 */
export function ShareQuestion({ ride, isLive }: { ride: RideView; isLive: boolean }) {
  const prompt = useSharePrompt(ride.id, !ride.is_shared, isLive);
  const answer = useAnswerSharePrompt(ride.id);
  const question = prompt.data;
  const seconds = useSecondsUntil(question?.status === 'PENDING' ? question.expires_at : null);
  if (!question) return null;
  if (question.status === 'ACCEPTED') {
    return <Alert tone="success">Your ride is open for sharing. Your fare went down to {formatTk(question.shared_fare_tk)}.</Alert>;
  }
  if (question.status !== 'PENDING' || seconds === 0) return null;
  return (
    <Alert title={`Share this ride and pay ${formatTk(question.shared_fare_tk)}?`}>
      <p>
        Your driver asks if someone going your way may join. You save {formatTk(question.saving_tk)} at once, even if nobody does.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" loading={answer.isPending} onClick={() => answer.mutate({ id: question.id, accept: true })}>
          Yes, share it
        </Button>
        <Button size="sm" variant="secondary" disabled={answer.isPending} onClick={() => answer.mutate({ id: question.id, accept: false })}>
          No, ride alone
        </Button>
        <span className="text-xs tabular-nums">{clock(seconds)} left</span>
      </div>
      <ErrorAlert error={answer.error} title="Your answer was not saved" className="mt-2" />
    </Alert>
  );
}
