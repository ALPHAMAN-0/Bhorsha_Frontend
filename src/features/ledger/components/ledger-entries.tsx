'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { formatDateTime, formatTk, humanize } from '@/lib/format';
import type { LedgerEntry } from '../types';

/** What each money event means to the owner of the account (the postings in ledger/postings.ts). */
const MEANING: Record<string, Record<string, string>> = {
  RIDER: {
    CHANGE_TO_CREDIT: 'Change the driver could not give, kept as ride credit',
    CREDIT_USED: 'Ride credit used for a fare',
    CANCELLATION_FEE: 'Late cancellation fee',
    FEES_COLLECTED: 'Unpaid fees, paid with a cash fare',
  },
  DRIVER: {
    CASH_FARE: 'Commission on a cash fare',
    DIGITAL_FARE: 'Fare the rider paid by bKash',
    CREDIT_USED: 'Part of a fare paid with ride credit',
    FEES_COLLECTED: "A rider's unpaid fees you collected in cash",
    CHANGE_TO_CREDIT: 'Change you kept for a rider',
    CANCELLATION_FEE: 'Cancellation fee from a rider',
    JAM_PROTECTION: 'Jam protection',
    DUES_PAID: 'Dues you paid by bKash',
    REFUND_DUE: 'Refund to a rider',
  },
};

export function entryMeaning(entry: Pick<LedgerEntry, 'kind' | 'account' | 'memo'>): string {
  // A driver who took over a ride collected the whole fare in cash; this is the first driver's part.
  if (entry.kind === 'CASH_FARE' && entry.account === 'DRIVER_EARNINGS') return 'Your part of a fare another driver collected';
  if (entry.kind === 'REVERSAL') return 'Correction';
  return MEANING[entry.account.split('_')[0]]?.[entry.kind] ?? entry.memo ?? humanize(entry.kind);
}

/** Lines of the user's own accounts, newest first; the rest is loaded with the cursor. */
export function LedgerEntries({
  entries,
  hasMore,
  loadingMore,
  onMore,
  empty,
}: {
  entries: LedgerEntry[];
  hasMore: boolean;
  loadingMore: boolean;
  onMore: () => void;
  empty: string;
}) {
  if (entries.length === 0) return <EmptyState title="Nothing here yet" description={empty} />;
  return (
    <>
      <ul className="divide-y divide-slate-100">
        {entries.map((entry) => (
          <MoneyRow key={entry.id} title={entryMeaning(entry)} when={entry.createdAt}>
            <span className={entry.amountTk < 0 ? 'text-rose-700' : 'text-emerald-700'}>
              {entry.amountTk < 0 ? '−' : '+'}
              {formatTk(Math.abs(entry.amountTk))}
            </span>
          </MoneyRow>
        ))}
      </ul>
      {hasMore && (
        <div className="border-t border-slate-100 p-3 text-center">
          <Button variant="secondary" size="sm" loading={loadingMore} onClick={onMore}>
            Load more
          </Button>
        </div>
      )}
    </>
  );
}

/** One line about money. The amount keeps its place on the right, also on a narrow phone. */
export function MoneyRow({ title, when, children }: { title: ReactNode; when: string; children: ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-4 px-5 py-3 text-sm">
      <div className="min-w-0 text-slate-900">
        {title}
        <p className="mt-0.5 text-xs text-slate-500">{formatDateTime(when)}</p>
      </div>
      <div className="shrink-0 text-right font-medium tabular-nums">{children}</div>
    </li>
  );
}
