import { isRole, type Role } from './roles';

/** The backend's access token (15 minutes). httpOnly, so no page script can ever read it. */
export const TOKEN_COOKIE = 'bhorsha_token';

/**
 * The refresh token: works once, for a new pair of tokens. httpOnly, and sent only to the session
 * routes (REFRESH_PATH), so no other route of this app ever sees it.
 */
export const REFRESH_COOKIE = 'bhorsha_refresh';
export const REFRESH_PATH = '/api/session';

/**
 * The logged-in user's public profile, kept as long as the refresh token. Display and routing
 * only: the token decides access.
 */
export const USER_COOKIE = 'bhorsha_user';

/** The part of the backend's PublicUser that the frontend keeps in its session. */
export interface SessionUser {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  role: Role;
}

/** The profile in the user cookie, or null when it is missing or broken. */
export function parseProfile(raw: string | undefined): SessionUser | null {
  if (!raw) return null;
  try {
    return toSessionUser(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return null;
  }
}

/** Keeps only the fields the frontend needs from the backend's PublicUser. */
export function toSessionUser(user: Record<string, unknown> | null): SessionUser | null {
  const { id, fullName, phone, email, role } = user ?? {};
  if (typeof id !== 'number' || typeof fullName !== 'string' || !isRole(role)) return null;
  return {
    id,
    fullName,
    phone: typeof phone === 'string' ? phone : '',
    email: typeof email === 'string' ? email : null,
    role,
  };
}

/**
 * Drops an access token the backend refused. The refresh token stays: the browser tries it next,
 * and only when that is refused too is the login over (app/api/session/refresh).
 */
export function dropAccessToken(store: { delete(name: string): unknown }): void {
  store.delete(TOKEN_COOKIE);
}
