/**
 * Idempotency keys for the API's write calls. The API runs a key once and answers a repeat
 * with the first answer (Bhorsha_Backend README §8), so:
 *
 * - each new action gets a new key;
 * - the same action sent again before a clear answer came back (a double click, or a retry after
 *   the connection dropped) sends the same key, so it cannot book or pay twice.
 *
 * An unanswered key is forgotten after two minutes. Otherwise booking the same trip an hour later
 * would get the old booking back instead of a new one.
 */
const UNANSWERED_FOR_MS = 2 * 60_000;

const unanswered = new Map<string, { key: string; at: number }>();

function newKey(): string {
  // randomUUID exists only on https and localhost; getRandomValues also works on a LAN address.
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** The key for an action (its method, path and body): the kept one while it is unanswered, else a new one. */
export function idempotencyKeyFor(action: string, now = Date.now()): string {
  for (const [other, entry] of unanswered) {
    if (now - entry.at > UNANSWERED_FOR_MS) unanswered.delete(other);
  }
  const kept = unanswered.get(action);
  if (kept) return kept.key;
  const key = newKey();
  unanswered.set(action, { key, at: now });
  return key;
}

/** The API answered clearly (done or refused): the next time is a new action. */
export function settleIdempotencyKey(action: string): void {
  unanswered.delete(action);
}
