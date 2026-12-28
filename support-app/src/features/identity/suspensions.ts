import type { Suspension } from './types';

const LIFTED: Record<string, string> = { STRIKE_REVOKED: 'a strike was taken back', APPEAL_ACCEPTED: 'an appeal was accepted' };

/** Why a suspension ended before its time. Null: it still runs, or ran to its end. */
export function endedEarly({ active, endsAt, liftedAt, liftedReason }: Suspension, now = Date.now()): string | null {
  if (liftedAt) return LIFTED[liftedReason ?? ''] ?? 'it was lifted';
  // An Admin can free the account without taking a strike back.
  return !active && Date.parse(endsAt) > now ? 'an Admin ended it' : null;
}
