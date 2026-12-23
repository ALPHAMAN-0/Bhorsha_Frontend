import { beforeEach, describe, expect, it, vi } from 'vitest';

const cookieStore = vi.hoisted(() => ({ value: undefined as string | undefined, deleted: [] as string[] }));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (name === 'bhorsha_token' && cookieStore.value ? { value: cookieStore.value } : undefined),
    delete: (name: string) => void cookieStore.deleted.push(name),
  }),
}));

import { POST } from './route';

/** An unsigned token with the claims the route reads (the backend checks the signature). */
function token(expiresInSeconds: number, role = 'SUPPORT'): string {
  const payload = Buffer.from(JSON.stringify({ sub: 7, role, exp: Math.floor(Date.now() / 1000) + expiresInSeconds })).toString('base64url');
  return `header.${payload}.signature`;
}

const fetchMock = vi.fn();

const ORIGIN = 'http://localhost:3001';
const post = (headers: Record<string, string> = {}) =>
  POST(new Request(`${ORIGIN}/api/realtime/ticket`, { method: 'POST', headers }));

beforeEach(() => {
  cookieStore.value = undefined;
  cookieStore.deleted = [];
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('POST /api/realtime/ticket', () => {
  it('answers 401 without a session and never calls the backend', async () => {
    const response = await post();
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 401 for an expired token', async () => {
    cookieStore.value = token(-30);
    expect((await post()).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the cookie token to the backend and returns only the ticket', async () => {
    const jwt = token(600);
    cookieStore.value = jwt;
    fetchMock.mockResolvedValue(
      Response.json({ success: true, message: 'OK', data: { ticket: 'abc123', expiresInSeconds: 60, secret: 'x' }, meta: {} }),
    );

    const response = await post();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ ticket: 'abc123', expiresInSeconds: 60 });
    expect(JSON.stringify(body)).not.toContain(jwt);
    expect(response.headers.get('cache-control')).toBe('no-store');

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/realtime\/ticket$/);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${jwt}`);
  });

  it('passes the backend error through with its status', async () => {
    cookieStore.value = token(600);
    const envelope = { success: false, error: { code: 'BAD_REQUEST', message: 'No login session', details: null }, meta: {} };
    fetchMock.mockResolvedValue(Response.json(envelope, { status: 400 }));

    const response = await post();
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(envelope);
  });

  it('answers 502 when the backend is not reachable', async () => {
    cookieStore.value = token(600);
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));
    const response = await post();
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe('BACKEND_UNREACHABLE');
  });

  it('refuses a cross-site request with 403 before touching the session or the backend', async () => {
    cookieStore.value = token(600);
    expect((await post({ 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    expect((await post({ origin: 'https://evil.example' })).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts a same-origin browser request', async () => {
    cookieStore.value = token(600);
    fetchMock.mockResolvedValue(Response.json({ success: true, data: { ticket: 't', expiresInSeconds: 60 }, meta: {} }));
    expect((await post({ origin: ORIGIN, 'sec-fetch-site': 'same-origin' })).status).toBe(200);
  });

  it('clears the session cookies when the backend rejects the token', async () => {
    cookieStore.value = token(600);
    const envelope = { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid token', details: null }, meta: {} };
    fetchMock.mockResolvedValue(Response.json(envelope, { status: 401 }));
    const response = await post();
    expect(response.status).toBe(401);
    expect(cookieStore.deleted.sort()).toEqual(['bhorsha_token', 'bhorsha_user']);
  });

  it('keeps the cookies on other backend errors', async () => {
    cookieStore.value = token(600);
    fetchMock.mockResolvedValue(Response.json({ success: false, error: { code: 'X', message: 'm', details: null }, meta: {} }, { status: 400 }));
    await post();
    expect(cookieStore.deleted).toEqual([]);
  });

  it('answers 502 when the backend sends no ticket', async () => {
    cookieStore.value = token(600);
    fetchMock.mockResolvedValue(Response.json({ success: true, data: {}, meta: {} }));
    expect((await post()).status).toBe(502);
  });

  it('answers 502 for a failed answer that is not an envelope', async () => {
    cookieStore.value = token(600);
    fetchMock.mockResolvedValue(new Response('<html>', { status: 503 }));
    expect((await post()).status).toBe(502);
  });
});
