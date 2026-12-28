'use client';

import Link from 'next/link';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { serverClock } from '@/lib/clock';
import { formatDateTime } from '@/lib/messages';
import { countedStrikes } from '@/lib/strikes';
import type { Suspension } from '@/lib/types';
import { Icon } from './Icon';
import { StrikeItem } from './StrikeItem';
import { TrustCard } from './TrustCard';
import { ErrorText } from './ui';

/** Where the driver stands: strikes, an appeal against one, suspensions and papers. */
export function StrikesPage() {
  const { data, error, reload } = useLoad(() =>
    Promise.all([api.strikes(), api.suspensions()]),
  );
  if (!data) {
    return error ? (
      <ErrorText>{error}</ErrorText>
    ) : (
      <p className="muted">Loading…</p>
    );
  }
  const [strikes, suspensions] = data;
  const past = suspensions.filter((suspension) => !suspension.active);
  return (
    <div className="trust">
      <ErrorText>{error}</ErrorText>
      <TrustCard
        counted={countedStrikes(strikes, suspensions, serverClock.now())}
        suspension={suspensions.find((suspension) => suspension.active)}
      />
      <PapersRow />
      <section>
        <h2>Your strikes</h2>
        {strikes.length === 0 ? (
          <p className="muted">You have no strikes.</p>
        ) : (
          <ul className="strikes">
            {strikes.map((strike) => (
              <StrikeItem key={strike.id} strike={strike} onAppealed={reload} />
            ))}
          </ul>
        )}
      </section>
      {past.length > 0 && (
        <section>
          <h2>Past suspensions</h2>
          <ul className="plain-list">
            {past.map((suspension) => (
              <li key={suspension.id}>{pastWords(suspension)}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="alert info">
        <Icon name="info" />
        <div>
          <strong>How strikes work</strong>
          <p>
            A strike follows a complaint that the Bhorsha team found true. It
            stops counting after a time, and you can appeal it once.
          </p>
        </div>
      </div>
    </div>
  );
}

/** How many papers are approved: without them all, a driver cannot go online. */
function PapersRow() {
  const { data: papers } = useLoad(api.papers);
  return (
    <Link href="/papers/" className="go-row">
      <span className="tile">
        <Icon name="file" />
      </span>
      <span className="doc-text">
        Documents
        <span>
          {papers
            ? `${papers.approved} of ${papers.required} approved`
            : 'Licence, ID, vehicle papers'}
        </span>
      </span>
      <Icon name="next" />
    </Link>
  );
}

function pastWords({ startsAt, endsAt, liftedAt }: Suspension): string {
  const end = formatDateTime(liftedAt ?? endsAt);
  return `${formatDateTime(startsAt)} to ${end}${liftedAt ? ', ended early' : ''}`;
}
