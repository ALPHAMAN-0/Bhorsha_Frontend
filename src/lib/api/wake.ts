import 'client-only';
import { ApiError, SERVER_STARTING } from './errors';

/**
 * The API sleeps when nobody has used it for 15 minutes, and needs about a minute to wake up. Until
 * then its host refuses a call, or holds it and says nothing. This asks until the API answers, and
 * then makes the call again. Meanwhile the visitor reads why it takes so long
 * (components/layout/server-starting.tsx).
 */

/** From one try to the next. It is what Render says in Retry-After. */
const ASK_AGAIN_MS = 5_000;
const GIVE_UP_MS = 180_000;
/** Most calls have their answer by then. For the others it is worth asking why. */
const SLOW_CALL_MS = 1_000;
/** By then an API that is awake has said so. */
const ASLEEP_MS = 3_000;
/** /api/awake answers within 30 seconds. After this the connection has died without a word. */
const NO_ANSWER_MS = 35_000;

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

let starting = false;
const listeners = new Set<() => void>();

function tell(now: boolean): void {
  if (starting === now) return;
  starting = now;
  for (const listener of listeners) listener();
}

/** For useSyncExternalStore: whether the API is starting. */
export const apiStart = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  isStarting: () => starting,
};

async function ask(): Promise<void> {
  const giveUpAt = Date.now() + GIVE_UP_MS;
  const slow = setTimeout(tell, ASLEEP_MS, true);
  for (;;) {
    const next = pause(ASK_AGAIN_MS);
    const response = await fetch('/api/awake', { cache: 'no-store', signal: AbortSignal.timeout(NO_ANSWER_MS) }).catch(() => null);
    clearTimeout(slow);
    // It is awake, or there is nothing to wait for: no connection, or an API that is down. The call itself then says so.
    if (response?.status !== 503 || Date.now() > giveUpAt) return;
    tell(true);
    await next;
  }
}

let asking: Promise<void> | null = null;

/** Wakes the API up and waits until it answers. Everyone who waits shares one question: too many make the host refuse them all. */
export function untilAwake(): Promise<void> {
  asking ??= ask().finally(() => {
    asking = null;
    tell(false);
  });
  return asking;
}

/** Makes a call, and finds out why when it takes long: its host may be holding it until the API is awake. */
export async function explained<T>(call: () => Promise<T>): Promise<T> {
  const slow = setTimeout(untilAwake, SLOW_CALL_MS);
  try {
    return await call();
  } finally {
    clearTimeout(slow);
  }
}

/**
 * Makes a call. When the API sleeps, it waits and makes the call again. Only for calls that may
 * wait: reading, logging in, signing up. Any other says at once that it was refused, because someone
 * who sends an SOS must know.
 */
export async function whenAwake<T>(call: () => Promise<T>): Promise<T> {
  const giveUpAt = Date.now() + GIVE_UP_MS;
  for (;;) {
    if (starting) await untilAwake();
    const next = Date.now() + ASK_AGAIN_MS;
    try {
      return await explained(call);
    } catch (error) {
      if (!(error instanceof ApiError && error.code === SERVER_STARTING) || Date.now() > giveUpAt) throw error;
    }
    tell(true);
    // The host can also refuse a call of an API that is awake, when it got too many.
    await Promise.all([untilAwake(), pause(next - Date.now())]);
  }
}
