import { beforeEach, describe, expect, it, vi } from 'vitest';

const cookieStore = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (name: string) => (name === 'bhorsha_token' && cookieStore.value ? { value: cookieStore.value } : undefined) }),
}));

import { POST } from './route';

/** An unsigned token with the claims the route reads (the backend checks the signature). */
function token(expiresInSeconds: number, role = 'SUPPORT'): string {
  const payload = Buffer.from(JSON.stringify({ sub: 7, role, exp: Math.floor(Date.now() / 1000) + expiresInSeconds })).toString('base64url');
  return `header.${payload}.signature`;
}

const fetchMock = vi.fn();

beforeEach(() => {
  cookieStore.value = undefined;
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('POST /api/realtime/ticket', () => {
  it('answers 401 without a session and never calls the backend', async () => {
    const response = await POST();
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 401 for an expired token', async () => {
    cookieStore.value = token(-30);
    expect((await POST()).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the cookie token to the backend and returns only the ticket', async () => {
    const jwt = token(600);
    cookieStore.value = jwt;
    fetchMock.mockResolvedValue(
      Response.json({ success: true, message: 'OK', data: { ticket: 'abc123', expiresInSeconds: 60, secret: 'x' }, meta: {} }),
    );

    const response = await POST();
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

    const response = await POST();
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(envelope);
  });

  it('answers 502 when the backend is not reachable', async () => {
    cookieStore.value = token(600);
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));
    const response = await POST();
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe('BACKEND_UNREACHABLE');
  });

  it('answers 502 when the backend sends no ticket', async () => {
    cookieStore.value = token(600);
    fetchMock.mockResolvedValue(Response.json({ success: true, data: {}, meta: {} }));
    expect((await POST()).status).toBe(502);
  });

  it('answers 502 for a failed answer that is not an envelope', async () => {
    cookieStore.value = token(600);
    fetchMock.mockResolvedValue(new Response('<html>', { status: 503 }));
    expect((await POST()).status).toBe(502);
  });
});
