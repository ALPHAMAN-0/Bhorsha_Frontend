import 'client-only';
import { loginPageFor } from '../auth/roles';
import { toSearch } from '../query-params';
import { ApiError, type ErrorEnvelope } from './errors';
import { idempotencyKeyFor, settleIdempotencyKey } from './idempotency';
import { sessionFetch } from './keep-alive';
import { explained, whenAwake } from './wake';

/**
 * The browser's only way to the backend. Every call goes to this app's own
 * /api/v1/* route (app/api/v1/[...path]/route.ts), which adds the token from the
 * httpOnly cookie and forwards it to NestJS. The paths are the ones in Swagger.
 */

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

/** page / limit lists (identity, fleet, pricing, trips): meta is { page, limit, total }. */
export interface PageMeta {
  page: number;
  limit: number;
  total: number;
}

export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

/** One answer of a list that is read with a cursor (the ledger). nextCursor null: the last page. */
export interface CursorPage<T> {
  data: T;
  nextCursor: number | null;
}

interface SuccessEnvelope {
  success: true;
  message: string;
  data: unknown;
  meta: Record<string, unknown>;
}

/** Leaves with a full page load. A move inside the app keeps the last pages in the tab, with the data of whoever was logged in. */
export function leaveFor(url: string): void {
  window.location.assign(url);
}

/** The login is over (keep-alive could not renew it): back to the login page, then back here. */
export function sendToLogin(): void {
  const { pathname, search } = window.location;
  if (pathname.startsWith('/login')) return;
  leaveFor(`${loginPageFor(pathname)}?reason=expired&next=${encodeURIComponent(pathname + search)}`);
}

/**
 * Whether the API has settled the action. A 5xx can hide one that was done (the gateway lost the
 * answer), and "still running" means the first try is not finished: both keep the key for a retry.
 */
function isFinalAnswer(status: number, json: SuccessEnvelope | ErrorEnvelope | null): boolean {
  if (status >= 500) return false;
  return !(status === 409 && json?.success === false && json.error.message.includes('Idempotency-Key is still running'));
}

async function request(
  method: string,
  path: string,
  options: { query?: Query; body?: unknown } = {},
): Promise<SuccessEnvelope | null> {
  const url = `/api/v1${path}${toSearch(options.query ?? {})}`;
  // A form with a file is sent as it is: the browser writes its Content-Type.
  const form = options.body instanceof FormData ? options.body : null;
  const body = form ?? (options.body === undefined ? undefined : JSON.stringify(options.body));
  const headers: Record<string, string> = {};
  if (typeof body === 'string') headers['Content-Type'] = 'application/json';
  // Booking, joining, accepting and paying are refused without a key; other writes ignore it.
  const action = method === 'GET' || form ? null : `${method} ${url} ${options.body === undefined ? '' : body}`;
  if (action) headers['Idempotency-Key'] = idempotencyKeyFor(action);

  let response: Response;
  try {
    response = await explained(() => sessionFetch(url, { method, cache: 'no-store', headers, body }, method !== 'GET'));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // The API may have done it: the key is kept, so trying again cannot book or pay twice.
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
  }
  const json =
    response.status === 204
      ? null
      : ((await response.json().catch(() => null)) as SuccessEnvelope | ErrorEnvelope | null);
  if (action && isFinalAnswer(response.status, json)) settleIdempotencyKey(action);

  if (response.status === 204) return null;

  if (!response.ok || !json || json.success !== true) {
    const failure = json && json.success === false ? json : null;
    if (response.status === 401) sendToLogin();
    throw new ApiError(
      response.status,
      failure?.error.code ?? `HTTP_${response.status}`,
      failure?.error.message ?? `The request failed (${response.status})`,
      failure?.error.details ?? null,
      failure?.meta.requestId,
    );
  }
  return json;
}

const read = (path: string, query?: Query) => whenAwake(() => request('GET', path, { query }));

export const api = {
  async get<T>(path: string, query?: Query): Promise<T> {
    return (await read(path, query))?.data as T;
  },
  /** For the page / limit lists: { items, meta: { page, limit, total } }. */
  async page<T>(path: string, query?: Query): Promise<Page<T>> {
    const json = await read(path, query);
    return { items: (json?.data ?? []) as T[], meta: json?.meta as unknown as PageMeta };
  },
  /** Data and meta together, for the cursor lists: meta is { limit, nextCursor }. */
  async cursor<T>(path: string, query?: Query): Promise<CursorPage<T>> {
    const json = await read(path, query);
    return { data: json?.data as T, nextCursor: (json?.meta.nextCursor as number | null | undefined) ?? null };
  },
  async post<T>(path: string, body?: unknown): Promise<T> {
    return (await request('POST', path, { body }))?.data as T;
  },
  async put<T>(path: string, body?: unknown): Promise<T> {
    return (await request('PUT', path, { body }))?.data as T;
  },
  async patch<T>(path: string, body?: unknown): Promise<T> {
    return (await request('PATCH', path, { body }))?.data as T;
  },
  async delete<T = void>(path: string, body?: unknown): Promise<T> {
    return (await request('DELETE', path, { body }))?.data as T;
  },
};
