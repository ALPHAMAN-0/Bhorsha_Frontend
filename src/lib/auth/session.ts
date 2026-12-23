import 'server-only';
import { cookies } from 'next/headers';
import { parseProfile, REFRESH_COOKIE, REFRESH_PATH, type SessionUser, TOKEN_COOKIE, USER_COOKIE } from './cookies';
import { readClaims, secondsLeft } from './token';

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};
const DAY_SECONDS = 86_400;
/** JWT_REFRESH_TTL_DAYS in the backend; only for the display cookie when the real value is not at hand. */
const DEFAULT_REFRESH_DAYS = 30;

/** What the backend's login and refresh return (SessionTokens in identity/sessions.service.ts). */
export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  refreshExpiresInDays: number;
}

/** The access token, or null when there is none or it has expired. */
export async function getToken(): Promise<string | null> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return null;
  const claims = readClaims(token);
  return claims && secondsLeft(claims) > 0 ? token : null;
}

export async function getRefreshToken(): Promise<string | null> {
  return (await cookies()).get(REFRESH_COOKIE)?.value ?? null;
}

/** The logged-in user. The id and role come from the token, never from the display cookie. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(TOKEN_COOKIE)?.value;
  const claims = token ? readClaims(token) : null;
  if (!claims || secondsLeft(claims) === 0) return null;
  // A missing or broken display cookie only costs the name in the header.
  const profile = parseProfile(store.get(USER_COOKIE)?.value);
  return {
    id: claims.sub,
    role: claims.role,
    fullName: profile?.fullName ?? `User ${claims.sub}`,
    phone: profile?.phone ?? '',
    email: profile?.email ?? null,
  };
}

/** Stores a new pair of tokens and the profile. Returns the seconds the access token is valid. */
export async function startSession(tokens: SessionTokens, user: SessionUser): Promise<number> {
  const claims = readClaims(tokens.accessToken);
  if (!claims) throw new Error('The API returned a token this app cannot read');
  const loginSeconds = tokens.refreshExpiresInDays * DAY_SECONDS;
  const store = await cookies();
  store.set(TOKEN_COOKIE, tokens.accessToken, { ...COOKIE_OPTIONS, maxAge: secondsLeft(claims) });
  store.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...COOKIE_OPTIONS,
    sameSite: 'strict',
    path: REFRESH_PATH,
    maxAge: loginSeconds,
  });
  // The role in the token is the newest one: an admin may have changed it since the login.
  store.set(USER_COOKIE, JSON.stringify({ ...user, id: claims.sub, role: claims.role }), {
    ...COOKIE_OPTIONS,
    maxAge: loginSeconds,
  });
  return secondsLeft(claims);
}

/** Replaces the display profile (after the user edits it). */
export async function refreshSessionUser(user: SessionUser): Promise<void> {
  const store = await cookies();
  const token = store.get(TOKEN_COOKIE)?.value;
  const claims = token ? readClaims(token) : null;
  if (!claims || claims.sub !== user.id) return;
  store.set(USER_COOKIE, JSON.stringify(user), { ...COOKIE_OPTIONS, maxAge: DEFAULT_REFRESH_DAYS * DAY_SECONDS });
}

/** Drops every session cookie: logged out, or the backend refused the refresh token. */
export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(TOKEN_COOKIE);
  store.delete(USER_COOKIE);
  store.delete({ name: REFRESH_COOKIE, path: REFRESH_PATH });
}
