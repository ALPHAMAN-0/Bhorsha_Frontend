import type { NextRequest } from 'next/server';
import { callBackend, failure, unreachable } from '@/lib/api/backend';
import { toSessionUser } from '@/lib/auth/cookies';
import { HOME_BY_ROLE } from '@/lib/auth/roles';
import { endSession, getSessionUser, getToken, type SessionTokens, startSession } from '@/lib/auth/session';
import { forbiddenOrigin, isSameOriginRequest } from '@/lib/security/same-origin';

/**
 * The frontend's own session, kept in httpOnly cookies:
 *   GET    who is logged in ({ user: null } when nobody)
 *   POST   log in with { phone, password } through the backend's POST /auth/login
 *   DELETE log out: ends the session at the backend, then drops the cookies
 * POST /api/session/refresh keeps it alive.
 */

export async function GET() {
  return Response.json({ user: await getSessionUser() }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  // Another site must not be able to log someone in to an account of its choice.
  if (!isSameOriginRequest(request.headers, request.nextUrl.origin)) return forbiddenOrigin();
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return failure(400, 'BAD_REQUEST', 'Send phone and password as JSON');

  const upstream = await callBackend(request, '/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    // Only the two login fields go through; the backend validates them.
    body: JSON.stringify({ phone: body.phone, password: body.password }),
  });
  if (!upstream) return unreachable();

  const json = (await upstream.json().catch(() => null)) as
    | { success: true; data: SessionTokens & { user: Record<string, unknown> } }
    | { success: false }
    | null;
  if (!upstream.ok || !json || json.success !== true) {
    return json ? Response.json(json, { status: upstream.status }) : failure(502, 'BAD_GATEWAY', 'Unexpected answer from the API');
  }

  const user = toSessionUser(json.data.user);
  if (!user) return failure(502, 'BAD_GATEWAY', 'The API returned an unknown user');
  const expiresInSeconds = await startSession(json.data, user);
  return Response.json(
    { user, home: HOME_BY_ROLE[user.role], expiresInSeconds },
    { headers: { 'cache-control': 'no-store' } },
  );
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request.headers, request.nextUrl.origin)) return forbiddenOrigin();
  const token = await getToken();
  // Best effort: when the API cannot be reached, this browser is still logged out.
  if (token) await callBackend(request, '/auth/logout', { method: 'POST', token });
  await endSession();
  return new Response(null, { status: 204 });
}
