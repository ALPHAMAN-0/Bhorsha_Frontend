'use client';

import { type FormEvent, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { api } from '@/lib/client';
import { serverClock } from '@/lib/clock';
import { formatDateTime } from '@/lib/messages';
import { appealWords, strikeBadge, strikeWords } from '@/lib/strikes';
import type { Strike } from '@/lib/types';
import { useDriver } from './DriverProvider';
import { ErrorText } from './ui';

/** One strike, whether it counts, and the driver's one appeal against it. */
export function StrikeItem({
  strike,
  onAppealed,
}: {
  strike: Strike;
  onAppealed: () => Promise<void>;
}) {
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
        <AppealForm strikeId={strike.id} onSent={onAppealed} />
      )}
    </li>
  );
}

function AppealForm({
  strikeId,
  onSent,
}: {
  strikeId: number;
  onSent: () => Promise<void>;
}) {
  const { say } = useDriver();
  const [statement, setStatement] = useState('');
  const { busy, error, run } = useAction();

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      await api.appeal(strikeId, statement.trim());
      say('Your appeal is sent.');
      await onSent();
    });
  }

  return (
    <details>
      <summary>Not fair? Ask us to look again</summary>
      <form className="stack" onSubmit={send}>
        <label>
          Tell us what happened. You can appeal once.
          <textarea
            required
            rows={4}
            maxLength={4000}
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
          />
        </label>
        <ErrorText>{error}</ErrorText>
        <button type="submit" className="wide" disabled={busy}>
          Send appeal
        </button>
      </form>
    </details>
  );
}
