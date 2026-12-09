import { cookies } from 'next/headers';
import { clearSessionCookies, TOKEN_COOKIE } from '@/lib/auth/cookies';
import { readClaims, secondsLeft } from '@/lib/auth/token';
import { backendUrl } from '@/lib/env';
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

function failure(status: number, code: string, message: string) {
  return Response.json(
    { success: false, error: { code, message, details: null }, meta: {} },
    { status, headers: { 'cache-control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  // A ticket is minted with the session cookie, so another site must not be able to ask for one.
  if (!isSameOriginRequest(request.headers, new URL(request.url).origin)) return forbiddenOrigin();

  const store = await cookies();
  const token = store.get(TOKEN_COOKIE)?.value;
  const claims = token ? readClaims(token) : null;
  if (!token || !claims || secondsLeft(claims) === 0) {
    return failure(401, 'UNAUTHORIZED', 'Log in again to open the live connection');
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${backendUrl()}/api/v1/realtime/ticket`, {
      method: 'POST',
      headers: { accept: 'application/json', authorization: `Bearer ${token}` },
      cache: 'no-store',
      redirect: 'error',
    });
  } catch {
    return failure(502, 'BACKEND_UNREACHABLE', 'The Bhorsha API is not reachable. Is the backend running?');
  }

  const json = (await upstream.json().catch(() => null)) as {
    success?: boolean;
    data?: { ticket?: unknown; expiresInSeconds?: unknown };
  } | null;

  // A rejected token is gone for good: drop the cookies, as the gateway does.
  if (upstream.status === 401) clearSessionCookies(store);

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
