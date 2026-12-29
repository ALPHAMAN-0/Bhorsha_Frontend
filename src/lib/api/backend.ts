import 'server-only';
import { isIP } from 'node:net';
import { backendUrl } from '@/lib/env';
import { SERVER_STARTING } from './errors';

/** An error in the API's own shape, from one of this app's routes. */
export function failure(status: number, code: string, message: string): Response {
  return Response.json(
    { success: false, error: { code, message, details: null }, meta: {} },
    { status, headers: { 'cache-control': 'no-store' } },
  );
}

export function unreachable(): Response {
  return failure(502, 'BACKEND_UNREACHABLE', 'The server does not answer. It may be starting: give it a minute.');
}

/** The API sleeps and has not seen the call, so the browser may send it again (wake.ts). */
export function starting(): Response {
  return failure(503, SERVER_STARTING, 'The server is starting, which takes about a minute. Please try again.');
}

/**
 * Who is really asking. The API limits logins and texted codes per network, and it only sees this
 * server's address. With WEB_GATEWAY_SECRET set (the same value on the API), it is told the
 * browser's address. Set it only on a host that writes X-Forwarded-For itself, as Vercel does:
 * elsewhere a client could send its own.
 */
function clientHeaders(incoming: Headers): Record<string, string> {
  const headers: Record<string, string> = {};
  const userAgent = incoming.get('user-agent');
  if (userAgent) headers['user-agent'] = userAgent;
  const secret = process.env.WEB_GATEWAY_SECRET;
  const ip = incoming.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  if (secret && isIP(ip)) {
    headers['x-gateway-secret'] = secret;
    headers['x-client-ip'] = ip;
  }
  return headers;
}

/**
 * Calls /api/v1<path> on NestJS for the browser that sent `request`. Null when it cannot be reached,
 * or not in time, and `starting` when its host refused the call because the API sleeps.
 */
export async function callBackend(
  request: Pick<Request, 'headers'>,
  path: string,
  init: { method: string; token?: string | null; headers?: Record<string, string>; body?: BodyInit; signal?: AbortSignal },
): Promise<Response | null> {
  try {
    const response = await fetch(`${backendUrl()}/api/v1${path}`, {
      method: init.method,
      headers: {
        accept: 'application/json',
        ...clientHeaders(request.headers),
        ...init.headers,
        ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body,
      signal: init.signal,
      cache: 'no-store',
      redirect: 'error',
    });
    // The API sends its errors as JSON, so any other error comes from its host. Render refuses calls
    // with 503 or 429 while the API sleeps. After a 502 or 504, nobody knows whether the API got the call.
    const fromHost = response.status >= 400 && !response.headers.get('content-type')?.includes('json');
    if (fromHost && (response.status === 503 || response.status === 429)) return starting();
    return fromHost && response.status >= 500 ? null : response;
  } catch {
    return null;
  }
}

/**
 * Whether the API answers in time. The question also wakes it up. An API that is awake needs less
 * than a second; for one that sleeps, the host can hold the question for a minute.
 */
export async function isAwake(request: Pick<Request, 'headers'>, withinMs: number): Promise<boolean> {
  const response = await callBackend(request, '', { method: 'GET', signal: AbortSignal.timeout(withinMs) });
  return response?.ok ?? false;
}
