'use client';

import { type FormEvent, useRef, useState } from 'react';
import { useNow } from '@/hooks/useNow';
import { formatWait, serverClock } from '@/lib/clock';
import { noShowSecondsLeft, pinDigits } from '@/lib/rides';
import { PIN_LENGTH, pinForm } from '@/lib/schemas';
import { ConfirmButton, ErrorText } from './ui';

interface Props {
  name: string;
  /** What the button does: the first rider starts the trip, the next ones get in. */
  label: string;
  busy: boolean;
  /** Why the last PIN was refused. */
  error: string | null;
  /** Resolves to false when the PIN was refused. */
  onPin: (pin: string) => Promise<boolean>;
}

/** The rider reads out the PIN from their app: the right person gets in the right car. */
export function PinForm({ name, label, busy, error, onPin }: Props) {
  const [pin, setPin] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const wrong = problem ?? error;
  const input = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = pinForm.safeParse({ pin });
    if (!checked.success) {
      setProblem(checked.error.issues[0].message);
      input.current?.focus();
      return;
    }
    if (!(await onPin(checked.data.pin))) {
      // The next digit starts the PIN again.
      input.current?.focus();
      input.current?.select();
    }
  }

  return (
    <form className="pin" noValidate onSubmit={(event) => void submit(event)}>
      <h3 id="pin-title">Ask {name} for the PIN</h3>
      <p id="pin-help" className="muted">
        The {PIN_LENGTH}-digit PIN is in {name}’s app. It makes sure the right
        person gets in.
      </p>
      {/* One real field over the four boxes: it can be pasted into and read aloud. */}
      <div className={wrong ? 'pin-boxes wrong' : 'pin-boxes'}>
        <input
          ref={input}
          inputMode="numeric"
          autoComplete="off"
          aria-labelledby="pin-title"
          aria-describedby="pin-help"
          aria-invalid={wrong !== null}
          value={pin}
          onChange={(event) => {
            setPin(pinDigits(event.target.value));
            setProblem(null);
          }}
          required
        />
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span
            key={i}
            className={
              i < pin.length
                ? undefined
                : i === pin.length
                  ? 'empty next'
                  : 'empty'
            }
            aria-hidden="true"
          >
            {pin[i] ?? '–'}
          </span>
        ))}
      </div>
      <ErrorText>{wrong}</ErrorText>
      <button type="submit" className="wide" disabled={busy}>
        {label}
      </button>
      <details>
        <summary>{name} can’t find the PIN?</summary>
        <p className="muted">
          It is on the page of this ride in {name}’s Bhorsha Ride app. Every
          ride has its own PIN, and the trip cannot start without it.
        </p>
      </details>
    </form>
  );
}

/** The API allows it 5 minutes after "I have arrived" (R5). */
export function NoShowButton({
  name,
  arrivedAt,
  busy,
  onNoShow,
}: {
  name: string;
  arrivedAt: string;
  busy: boolean;
  onNoShow: () => void;
}) {
  const now = useNow(serverClock.now);
  const left = noShowSecondsLeft(arrivedAt, now);
  if (left > 0) {
    return (
      <p className="muted">
        If {name} does not come, you can leave in {formatWait(left)}.
      </p>
    );
  }
  return (
    <ConfirmButton
      question={`Leave without ${name}?`}
      yes="Yes, leave"
      no="No, wait"
      disabled={busy}
      onConfirm={onNoShow}
    >
      {name} did not come
    </ConfirmButton>
  );
}
