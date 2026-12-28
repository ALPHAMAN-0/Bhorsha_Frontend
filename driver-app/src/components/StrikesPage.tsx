'use client';

import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { formatDateTime } from '@/lib/messages';
import type { Suspension } from '@/lib/types';
import { StrikeItem } from './StrikeItem';
import { ErrorText } from './ui';

/** The driver's strikes, an appeal against one, and the suspensions they led to. */
export function StrikesPage() {
  const { data, error, reload } = useLoad(() =>
    Promise.all([api.strikes(), api.suspensions()]),
  );
  const [strikes, suspensions] = data ?? [];
  const past = suspensions?.filter((suspension) => !suspension.active);
  return (
    <>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <p className="muted">Loading…</p>}
      {suspensions
        ?.filter((suspension) => suspension.active)
        .map((suspension) => (
          <section key={suspension.id} className="card strong">
            <h2>Suspended until {formatDateTime(suspension.endsAt)}</h2>
            <p>
              You got {suspension.strikeCount} strikes that count at the same
              time. If one is not fair, tell us below.
            </p>
          </section>
        ))}
      {strikes?.length === 0 && <p>You have no strikes. Keep it up.</p>}
      {strikes && strikes.length > 0 && (
        <section className="card">
          <h2>Your strikes</h2>
          <p className="muted">
            A strike follows a complaint that the Bhorsha team found true.
            Strikes that count at the same time can suspend you.
          </p>
          <ul className="list">
            {strikes.map((strike) => (
              <StrikeItem key={strike.id} strike={strike} onAppealed={reload} />
            ))}
          </ul>
        </section>
      )}
      {past && past.length > 0 && (
        <section className="card">
          <h2>Past suspensions</h2>
          <ul className="plain-list">
            {past.map((suspension) => (
              <li key={suspension.id}>{pastWords(suspension)}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function pastWords({ startsAt, endsAt, liftedAt }: Suspension): string {
  const end = formatDateTime(liftedAt ?? endsAt);
  return `${formatDateTime(startsAt)} to ${end}${liftedAt ? ', ended early' : ''}`;
}
