import 'client-only';
import { ApiError, SERVER_STARTING } from './errors';
import { apiStart } from './wake';

/**
 * Keeps the login alive. The access token lasts 15 minutes and sits in an httpOnly cookie;
 * POST /api/session/refresh swaps the refresh token for a new pair. A refresh token works once and
 * the API ends the login when one is used twice, so only one renewal may run at a time in this
 * browser, whichever tab asks: that is what the Web Lock is for.
 */

/** When the access token runs out, by this device's own clock (its clock may differ from the server's). */
const UNTIL_KEY = 'bhorsha:token-until';
/** Why the login ended, for the login page. */
const REASON_KEY = 'bhorsha:logged-out';
const LOCK = 'bhorsha:refresh';
/** Renew this long before the end, so the token cannot run out on the way. */
const MARGIN_MS = 30_000;
const REFRESH_TIMEOUT_MS = 20_000;

/** For browsers that block storage: each tab then remembers for itself. */
let memoryUntil: number | null = null;

function readUntil(): number | null {
  try {
    const raw = window.localStorage.getItem(UNTIL_KEY);
    const value = raw === null ? null : Number(raw);
    return value !== null && Number.isFinite(value) ? value : null;
  } catch {
    return memoryUntil;
  }
}

/** Called with the lifetime every login and renewal answers with. */
export function rememberToken(expiresInSeconds: number): void {
  memoryUntil = Date.now() + expiresInSeconds * 1000;
  try {
    window.localStorage.setItem(UNTIL_KEY, String(memoryUntil));
    window.sessionStorage.removeItem(REASON_KEY);
  } catch {
    // Remembered in this tab only.
  }
}

export function forgetToken(reason?: string): void {
  memoryUntil = null;
  try {
    window.localStorage.removeItem(UNTIL_KEY);
    if (reason) window.sessionStorage.setItem(REASON_KEY, reason);
  } catch {
    // Nothing was stored.
  }
}

/** The API's reason for the last forced logout ("the password was changed"), or null. */
export function loggedOutReason(): string | null {
  try {
    return window.sessionStorage.getItem(REASON_KEY);
  } catch {
    return null;
  }
}

let tabQueue: Promise<unknown> = Promise.resolve();

/** One at a time across tabs; without Web Locks (old browsers, plain http), one at a time in this tab. */
async function oneAtATime<T>(work: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) return await navigator.locks.request(LOCK, work);
  const mine = tabQueue.then(work, work);
  tabQueue = mine.catch(() => undefined);
  return mine;
}

/**
 * Gets a new access token. `seen` is what the caller knew (readUntil) when it decided to ask: when
 * it has changed by the time the lock is free, another call already renewed. False when the login
 * is over; throws when the server cannot be reached, which says nothing about the login. `urgent`:
 * a user has pressed something.
 */
async function renew(seen: number | null, urgent: boolean): Promise<boolean> {
  return oneAtATime(async () => {
    const now = readUntil();
    if (now !== seen && now !== null && now > Date.now()) return true;
    // The API seems to be asleep, so all calls wait together (wake.ts). That is a guess on a slow line,
    // and no reason to refuse an SOS: what a user has pressed is always tried.
    if (apiStart.isStarting() && !urgent) throw new ApiError(503, SERVER_STARTING, 'The server is starting. Please try again in a minute.');
    let response: Response;
    try {
      response = await fetch('/api/session/refresh', {
        method: 'POST',
        cache: 'no-store',
        signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
      });
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
    }
    const json = (await response.json().catch(() => null)) as {
      expiresInSeconds?: number;
      error?: { code: string; message: string };
    } | null;
    if (response.ok && typeof json?.expiresInSeconds === 'number') {
      rememberToken(json.expiresInSeconds);
      return true;
    }
    if (response.status === 401) {
      // Only say why when someone was logged in here.
      forgetToken(seen === null ? undefined : json?.error?.message);
      return false;
    }
    throw new ApiError(
      response.status,
      json?.error?.code ?? `HTTP_${response.status}`,
      json?.error?.message ?? 'Could not renew the login. Try again in a moment.',
    );
  });
}

/** Renews the login first when it is about to run out. Does nothing for a visitor. */
export async function keepAlive(urgent = false): Promise<void> {
  const until = readUntil();
  if (until !== null && until - Date.now() < MARGIN_MS) await renew(until, urgent);
}

/**
 * fetch for this app's own API routes, with the login kept alive around it. A 401 all the same
 * (an ended session, or a device clock that is off) gets one renewal and one more try.
 */
export async function sessionFetch(url: string, init: RequestInit = {}, urgent = false): Promise<Response> {
  await keepAlive(urgent);
  const seen = readUntil();
  const response = await fetch(url, init);
  if (response.status !== 401) return response;
  return (await renew(seen, urgent)) ? fetch(url, init) : response;
}

/** One renewal for a page that finds nobody logged in, in case only the short token is gone. */
export function tryRenew(): Promise<boolean> {
  return renew(readUntil(), false);
}
