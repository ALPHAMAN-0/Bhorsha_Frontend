import { Capacitor, CapacitorHttp } from '@capacitor/core';

type NativeRequest = Pick<typeof CapacitorHttp, 'request'>;

const TIMEOUT_MS = 20_000;

/**
 * fetch, except with the Android app in the background: after 5 minutes there Android slows down
 * every call a web page makes, so the location would come too late. Then the phone itself makes
 * the call. Files always go the normal way: a driver sends them with the app open.
 */
export const phoneFetch: typeof fetch = (input, init) =>
  Capacitor.isNativePlatform() &&
  document.hidden &&
  typeof input === 'string' &&
  (init?.body == null || typeof init.body === 'string')
    ? nativeFetch(input, init)
    : fetch(input, init);

/** One JSON call made by the phone, answered the way fetch answers. */
export async function nativeFetch(
  url: string,
  init: RequestInit = {},
  http: NativeRequest = CapacitorHttp,
): Promise<Response> {
  const { status, data } = await http.request({
    url,
    method: init.method ?? 'GET',
    headers: Object.fromEntries(new Headers(init.headers)),
    data: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
    connectTimeout: TIMEOUT_MS,
    readTimeout: TIMEOUT_MS,
  });
  const text = typeof data === 'string' ? data : JSON.stringify(data ?? null);
  // An answer without content may not have a body at all.
  return new Response(status === 204 ? null : text, { status });
}
