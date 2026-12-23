import { cookies } from 'next/headers';
import { callBackend, failure, unreachable } from '@/lib/api/backend';
import { dropAccessToken, TOKEN_COOKIE } from '@/lib/auth/cookies';
import { readClaims, secondsLeft } from '@/lib/auth/token';
import { forbiddenOrigin, isSameOriginRequest } from '@/lib/security/same-origin';

/**
 * POST /api/realtime/ticket: a one-time socket ticket for the browser.
 *
 * The browser cannot read the JWT (httpOnly cookie), so this route asks the
 * backend for a ticket with the cookie's token and returns only the ticket and
 * its lifetime. The browser then opens the Socket.IO connection to the API with
 * `auth: { ticket }`. A ticket works once for 60 seconds, so a reconnect calls
 * this route again.
 */

export async function POST(request: Request) {
  // A ticket is minted with the session cookie, so another site must not be able to ask for one.
  if (!isSameOriginRequest(request.headers, new URL(request.url).origin)) return forbiddenOrigin();

  const store = await cookies();
  const token = store.get(TOKEN_COOKIE)?.value;
  const claims = token ? readClaims(token) : null;
  if (!token || !claims || secondsLeft(claims) === 0) {
    return failure(401, 'UNAUTHORIZED', 'Log in again to open the live connection');
  }

  const upstream = await callBackend(request, '/realtime/ticket', { method: 'POST', token });
  if (!upstream) return unreachable();

  const json = (await upstream.json().catch(() => null)) as {
    success?: boolean;
    data?: { ticket?: unknown; expiresInSeconds?: unknown };
  } | null;

  // As in the gateway: the browser renews the login after a 401 and asks again.
  if (upstream.status === 401) dropAccessToken(store);

  if (!upstream.ok) {
    // The backend's own error envelope passes through, so the page can show its message.
    if (json && json.success === false) {
      return Response.json(json, { status: upstream.status, headers: { 'cache-control': 'no-store' } });
    }
    return failure(upstream.status === 401 ? 401 : 502, 'BAD_GATEWAY', 'Unexpected answer from the API');
  }

  const ticket = json?.data?.ticket;
  if (typeof ticket !== 'string' || ticket.length === 0) {
    return failure(502, 'BAD_GATEWAY', 'The API returned no socket ticket');
  }
  const expiresInSeconds = typeof json?.data?.expiresInSeconds === 'number' ? json.data.expiresInSeconds : 60;
  return Response.json({ ticket, expiresInSeconds }, { headers: { 'cache-control': 'no-store' } });
}
