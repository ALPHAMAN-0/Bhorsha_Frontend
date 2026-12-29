import 'server-only';
import { isIP } from 'node:net';
import { backendUrl } from '@/lib/env';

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

/** Calls /api/v1<path> on NestJS for the browser that sent `request`. Null when it cannot be reached, or not in time. */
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
    // While the API starts or is down, its host answers with a web page. The API itself always sends JSON.
    const fromHost = response.status >= 500 && !response.headers.get('content-type')?.includes('json');
    return fromHost ? null : response;
  } catch {
    return null;
  }
}
