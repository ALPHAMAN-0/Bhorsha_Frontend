import { formatDateTime } from './messages';
import type { Appeal, Strike, Suspension } from './types';

/** This many strikes that count at the same time suspend a driver (STRIKES_TO_SUSPEND). */
export const STRIKES_TO_SUSPEND = 3;

/**
 * How many strikes count towards the next suspension, as the API counts them: not one that ended,
 * one whose appeal is being read, or one that already led to a suspension.
 */
export function countedStrikes(
  strikes: Strike[],
  suspensions: Suspension[],
  now: number,
): number {
  const usedUntil = Math.max(
    0,
    ...suspensions
      .filter((suspension) => !suspension.liftedAt)
      .map((suspension) => Date.parse(suspension.startsAt)),
  );
  return strikes.filter(
    (strike) =>
      strike.status === 'ACTIVE' &&
      strike.appeal?.status !== 'PENDING' &&
      Date.parse(strike.expires_at) > now &&
      Date.parse(strike.issued_at) > usedUntil,
  ).length;
}

/** Whether a strike still counts towards a suspension. */
export function strikeWords(strike: Strike, now: number): string {
  if (strike.status !== 'ACTIVE') {
    return 'Taken back.';
  }
  if (strike.appeal?.status === 'PENDING') {
    return 'Does not count while your appeal is read.';
  }
  return Date.parse(strike.expires_at) > now
    ? `Counts until ${formatDateTime(strike.expires_at)}.`
    : 'No longer counts.';
}

/** The same in a word or two, with the look of its badge. */
export function strikeBadge(
  strike: Strike,
  now: number,
): { label: string; look: string } {
  if (strike.status !== 'ACTIVE') {
    return { label: 'Taken back', look: 'badge online' };
  }
  if (strike.appeal?.status === 'PENDING') {
    return { label: 'Appeal sent', look: 'badge warn' };
  }
  return Date.parse(strike.expires_at) > now
    ? { label: 'Counts', look: 'badge bad' }
    : { label: 'Ended', look: 'badge' };
}

/** What came of an appeal, with the reason the Bhorsha team gave. */
export function appealWords(appeal: Appeal): string {
  if (appeal.status === 'PENDING') {
    return `You appealed on ${formatDateTime(appeal.created_at)}. The Bhorsha Ride team reads it.`;
  }
  const answer =
    appeal.status === 'ACCEPTED'
      ? 'Your appeal was accepted'
      : 'Your appeal was turned down';
  return appeal.decision_reason
    ? `${answer}: ${appeal.decision_reason}`
    : `${answer}.`;
}
