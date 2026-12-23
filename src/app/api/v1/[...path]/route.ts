import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { callBackend, failure, unreachable } from '@/lib/api/backend';
import { dropAccessToken, TOKEN_COOKIE, toSessionUser } from '@/lib/auth/cookies';
import { refreshSessionUser } from '@/lib/auth/session';
import { readClaims, secondsLeft } from '@/lib/auth/token';
import { forbiddenOrigin, isSameOriginRequest, isStateChanging } from '@/lib/security/same-origin';

/**
 * Backend-for-frontend gateway: /api/v1/<path> here = /api/v1/<path> on NestJS.
 *
 * The browser calls this app on its own origin, so the backend needs no CORS.
 * This handler adds the access token from the httpOnly cookie, so page scripts
 * never hold it. The upstream origin is fixed (BACKEND_URL); only the path and
 * query come from the request, so the token cannot be sent anywhere else.
 */

/** These go through /api/session, which keeps the tokens out of the browser. */
const BLOCKED = new Set(['auth/login', 'auth/refresh', 'auth/logout']);

/**
 * What a download needs besides its type: its name, and that nobody may cache or re-guess it.
 * Not content-length: fetch has already unzipped the body, so the length can differ.
 */
const PASSED_BACK = ['content-type', 'content-disposition', 'cache-control', 'x-content-type-options'];

async function forward(request: NextRequest, ctx: RouteContext<'/api/v1/[...path]'>) {
  // The cookie is sent along automatically, so a state-changing call must come from this app.
  if (isStateChanging(request.method) && !isSameOriginRequest(request.headers, request.nextUrl.origin)) {
    return forbiddenOrigin();
  }
  const { path } = await ctx.params;
  if (path.some((segment) => segment === '' || segment === '.' || segment === '..')) {
    return failure(400, 'BAD_REQUEST', 'Invalid path');
  }
  const joined = path.map(encodeURIComponent).join('/');
  if (BLOCKED.has(joined)) return failure(404, 'NOT_FOUND', 'Log in through /api/session');

  const store = await cookies();
  const token = store.get(TOKEN_COOKIE)?.value;
  const claims = token ? readClaims(token) : null;

  const headers: Record<string, string> = {};
  // Without the key the API refuses to book, join, accept or pay.
  for (const name of ['content-type', 'idempotency-key']) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  const live = token !== undefined && claims !== null && secondsLeft(claims) > 0;
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const upstream = await callBackend(request, `/${joined}${request.nextUrl.search}`, {
    method: request.method,
    token: live ? token : null,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
  });
  if (!upstream) return unreachable();

  // The browser renews the login after a 401 and tries again (lib/api/keep-alive.ts).
  if (upstream.status === 401 && token) dropAccessToken(store);

  // Editing your own profile also updates the name in the header.
  if (request.method === 'PATCH' && claims && joined === `users/${claims.sub}` && upstream.ok) {
    const json = (await upstream.clone().json().catch(() => null)) as { data?: Record<string, unknown> } | null;
    const user = json?.data ? toSessionUser(json.data) : null;
    if (user) await refreshSessionUser(user);
  }

  const responseHeaders = new Headers();
  for (const name of PASSED_BACK) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  return new Response(upstream.status === 204 ? null : upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
