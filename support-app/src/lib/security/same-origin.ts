/**
 * Origin check for the BFF routes that act with the session cookie.
 *
 * The cookie is SameSite-protected, but a state-changing route should not rely
 * on that alone. Browsers tell where a request came from: `Sec-Fetch-Site` and
 * `Origin`. A request from another site is refused; a request without these
 * headers (curl, server-to-server) carries no browser cookie risk and passes.
 */

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** True for methods that change state and so need the origin check. */
export function isStateChanging(method: string): boolean {
  return !SAFE_METHODS.has(method.toUpperCase());
}

/**
 * @param headers the request headers
 * @param ownOrigin the origin this app is served from, e.g. request.nextUrl.origin
 */
export function isSameOriginRequest(headers: Headers, ownOrigin: string): boolean {
  if (headers.get('sec-fetch-site')?.trim().toLowerCase() === 'cross-site') return false;

  const origin = headers.get('origin');
  if (origin === null) return true;

  let own: URL;
  let from: URL;
  try {
    own = new URL(ownOrigin);
    from = new URL(origin); // the literal "null" origin fails here and is refused
  } catch {
    return false;
  }
  if (from.origin === own.origin) return true;

  // Behind a proxy the app may see an internal origin; the host the browser used is what counts.
  const forwarded = headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwarded || headers.get('host');
  return host !== null && host !== undefined && host !== '' && from.host === host && from.protocol === own.protocol;
}

/** A 403 envelope in the API's own shape. */
export function forbiddenOrigin(): Response {
  return Response.json(
    { success: false, error: { code: 'FORBIDDEN', message: 'Cross-site requests are not allowed', details: null }, meta: {} },
    { status: 403, headers: { 'cache-control': 'no-store' } },
  );
}
