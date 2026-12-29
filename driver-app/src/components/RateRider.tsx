'use client';

import type { FormEvent } from 'react';
import { useForm } from '@/hooks/useForm';
import { api } from '@/lib/client';
import { MAX, ratingForm } from '@/lib/schemas';
import { TextField } from './TextField';
import { ErrorText } from './ui';

const STARS = [1, 2, 3, 4, 5];

interface Props {
  rideId: number;
  riderId: number;
  rider: string;
  onRated: (stars: number) => void;
  /** With this the form ends in "Done", which also works without a rating. */
  onSkip?: () => void;
}

/** One to five stars for a rider after their trip. */
export function RateRider({ rideId, riderId, rider, onRated, onSkip }: Props) {
  const { field, values, submit, busy, error } = useForm(ratingForm, {
    score: '',
    comment: '',
  });
  const score = field('score');
  const stars = values.score ? Number(values.score) : null;
  const rate = submit(async (rating) => {
    await api.rate(rideId, riderId, rating.score, rating.comment);
    onRated(rating.score);
  });

  function send(event: FormEvent<HTMLFormElement>) {
    if (stars === null && onSkip) {
      event.preventDefault();
      onSkip();
      return;
    }
    rate(event);
  }

  return (
    <form className="stack" noValidate onSubmit={send}>
      <fieldset className="stars">
        <legend>How was {rider}?</legend>
        {STARS.map((n) => (
          <label key={n} className={n <= (stars ?? 0) ? 'lit' : undefined}>
            <input
              type="radio"
              name={`stars-${rideId}-${riderId}`}
              className="sr-only"
              checked={stars === n}
              onChange={() => score.onChange(String(n))}
            />
            <span aria-hidden="true">★</span>
            <span className="sr-only">{n === 1 ? '1 star' : `${n} stars`}</span>
          </label>
        ))}
      </fieldset>
      {stars !== null && (
        <TextField
          label="Anything to add? (optional)"
          field={field('comment')}
          maxLength={MAX.comment}
        />
      )}
      {!onSkip && stars !== null && (
        <button type="submit" className="secondary" disabled={busy}>
          Send rating
        </button>
      )}
      <ErrorText>{error}</ErrorText>
      {onSkip && (
        <button type="submit" className="wide" disabled={busy}>
          Done
        </button>
      )}
      {onSkip && error && (
        <button type="button" className="secondary" onClick={onSkip}>
          Finish without a rating
        </button>
      )}
    </form>
  );
}
