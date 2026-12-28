'use client';

import { useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { formatDateTime } from '@/lib/messages';
import {
  entryWords,
  type PeriodName,
  PERIODS,
  periodStart,
  signedTk,
} from '@/lib/money';
import { formatTk } from '@/lib/rides';
import type { Earnings, LedgerEntry, RideEarnings } from '@/lib/types';
import { BalanceCard } from './BalanceCard';
import { ErrorText } from './ui';

/** What the driver made, what they owe Bhorsha, and paying it by bKash. */
export function EarningsPage() {
  const [period, setPeriod] = useState<PeriodName>('today');
  // The balance is the same for every period: it stays while another period loads.
  const [balance, setBalance] = useState<Earnings | null>(null);
  const { data, error, reload } = useLoad(
    async () => {
      const answer = await api.earnings(periodStart(period, Date.now()));
      setBalance(answer.earnings);
      return answer;
    },
    { key: period },
  );

  return (
    <>
      <h1>Earnings</h1>
      <ErrorText>{error}</ErrorText>
      {balance && (
        <BalanceCard earnings={balance} onPaid={() => void reload()} />
      )}
      <div className="chips" role="group" aria-label="Show earnings for">
        {PERIODS.map(({ name, label }) => (
          <button
            key={name}
            type="button"
            aria-pressed={period === name}
            onClick={() => setPeriod(name)}
          >
            {label}
          </button>
        ))}
      </div>
      {data ? (
        <>
          <RidesCard earned={data.earnings.rideEarnings} />
          <Entries
            key={period}
            first={data.earnings.entries}
            firstCursor={data.nextCursor}
            period={period}
          />
        </>
      ) : (
        !error && <p className="muted">Loading…</p>
      )}
    </>
  );
}

function RidesCard({ earned }: { earned: RideEarnings }) {
  const lines: [string, number][] = [
    [
      `Cash you took (${earned.cashRideCount} ${earned.cashRideCount === 1 ? 'ride' : 'rides'})`,
      earned.cashFaresCollectedTk,
    ],
    ['Commission to Bhorsha', -earned.cashCommissionTk],
    ['Jam protection', earned.jamProtectionTk],
    ['Cancellation fees', earned.cancellationFeesEarnedTk],
  ];
  return (
    <section className="card">
      <h2>From your rides</h2>
      <dl className="sums">
        {lines.map(([label, amount]) => (
          <div key={label} className="row">
            <dt>{label}</dt>
            <dd>{formatSum(amount)}</dd>
          </div>
        ))}
        <div className="row total">
          <dt>Cash you keep</dt>
          <dd>{formatTk(earned.netCashEarningsTk)}</dd>
        </div>
      </dl>
    </section>
  );
}

const formatSum = (amount: number) =>
  amount < 0 ? signedTk(amount) : formatTk(amount);

function Entries({
  first,
  firstCursor,
  period,
}: {
  first: LedgerEntry[];
  firstCursor: number | null;
  period: PeriodName;
}) {
  const [more, setMore] = useState<LedgerEntry[]>([]);
  const [cursor, setCursor] = useState(firstCursor);
  const { busy, error, run } = useAction();
  const entries = [...first, ...more];

  function showMore() {
    void run(async () => {
      const next = await api.earnings(
        periodStart(period, Date.now()),
        cursor ?? undefined,
      );
      setMore([...more, ...next.earnings.entries]);
      setCursor(next.nextCursor);
    });
  }

  return (
    <section className="card">
      <h2>Between you and Bhorsha</h2>
      {entries.length === 0 ? (
        <p className="muted">Nothing in this time.</p>
      ) : (
        <ul className="plain-list">
          {entries.map((entry) => (
            <li key={entry.id} className="row">
              <span>
                {entryWords(entry)}
                <br />
                <span className="muted">{formatDateTime(entry.createdAt)}</span>
              </span>
              <strong>{signedTk(entry.amountTk)}</strong>
            </li>
          ))}
        </ul>
      )}
      <ErrorText>{error}</ErrorText>
      {cursor !== null && (
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={showMore}
        >
          Show more
        </button>
      )}
    </section>
  );
}
