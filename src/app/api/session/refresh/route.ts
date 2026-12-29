import type { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { callBackend, failure, notAwake, starting, unreachable } from '@/lib/api/backend';
import { SERVER_STARTING } from '@/lib/api/errors';
import { parseProfile, USER_COOKIE } from '@/lib/auth/cookies';
import { endSession, getRefreshToken, type SessionTokens, startSession } from '@/lib/auth/session';
import { readClaims } from '@/lib/auth/token';
import { forbiddenOrigin, isSameOriginRequest } from '@/lib/security/same-origin';

/**
 * POST /api/session/refresh: swaps the refresh token for a new pair (POST /auth/refresh).
 *
 * A refresh token works once, and the API ends the login when one is used twice. So only the
 * browser calls this, one tab at a time (lib/api/keep-alive.ts); no page or other route does.
 * 401 means the login is over, with the API's reason; the cookies are gone by then.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request.headers, request.nextUrl.origin)) return forbiddenOrigin();
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    await endSession();
    return failure(401, 'UNAUTHORIZED', 'Log in to continue');
  }

  // The token works once, and the API ends a login whose token comes again. While it sleeps, its host
  // keeps every try and hands them all over at the end. So the token goes only to an API that answers.
  const asleep = await notAwake(request, 5_000);
  if (asleep) return asleep;

  const upstream = await callBackend(request, '/auth/refresh', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!upstream) return unreachable();
  const json = (await upstream.json().catch(() => null)) as
    | { success: true; data: SessionTokens }
    | { success: false; error: { code: string; message: string } }
    | null;

  if (upstream.status === 401) {
    await endSession();
    return failure(401, 'UNAUTHORIZED', json?.success === false ? json.error.message : 'Log in to continue');
  }
  // Refused by the host after all: the token is unused, and the browser may send it again.
  if (json?.success === false && json.error.code === SERVER_STARTING) return starting();
  const claims = json?.success ? readClaims(json.data.accessToken) : null;
  if (!upstream.ok || !json?.success || !claims) {
    // Not an answer about the login (the API is too busy, for example): the cookies stay for a retry.
    return failure(502, 'BAD_GATEWAY', 'Could not renew the login. Try again in a moment.');
  }

  const profile = parseProfile((await cookies()).get(USER_COOKIE)?.value);
  const user = profile ?? { id: claims.sub, fullName: `User ${claims.sub}`, phone: '', email: null, role: claims.role };
  const expiresInSeconds = await startSession(json.data, user);
  return Response.json({ expiresInSeconds }, { headers: { 'cache-control': 'no-store' } });
}
