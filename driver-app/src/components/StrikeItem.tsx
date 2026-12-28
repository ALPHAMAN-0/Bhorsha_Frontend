'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { serverClock } from '@/lib/clock';
import { formatDateTime } from '@/lib/messages';
import { appealWords, strikeBadge, strikeWords } from '@/lib/strikes';
import type { Strike } from '@/lib/types';
import { FormNotLoaded } from './FormNotLoaded';

/** Fetched when it is first opened: Zod comes with it. */
const AppealForm = dynamic(() =>
  import('./AppealForm').then(
    (form) => form.AppealForm,
    () => FormNotLoaded,
  ),
);

/** One strike, whether it counts, and the driver's one appeal against it. */
export function StrikeItem({
  strike,
  onAppealed,
}: {
  strike: Strike;
  onAppealed: () => Promise<void>;
}) {
  const [wasOpened, setWasOpened] = useState(false);
  const now = serverClock.now();
  const badge = strikeBadge(strike, now);
  return (
    <li>
      <div className="row">
        <strong>{strike.reason}</strong>
        <span className={badge.look}>{badge.label}</span>
      </div>
      <span className="muted">
        {formatDateTime(strike.issued_at)}. {strikeWords(strike, now)}
      </span>
      {strike.appeal && <p>{appealWords(strike.appeal)}</p>}
      {!strike.appeal && strike.status === 'ACTIVE' && (
        <details onToggle={() => setWasOpened(true)}>
          <summary>Not fair? Ask us to look again</summary>
          {wasOpened && <AppealForm strikeId={strike.id} onSent={onAppealed} />}
        </details>
      )}
    </li>
  );
}
