import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

interface SetCookie {
  name: string;
  value: string;
  path?: string;
  httpOnly?: boolean;
  sameSite?: string;
  maxAge?: number;
}
const jar = vi.hoisted(() => ({ values: new Map<string, string>(), set: [] as unknown[], deleted: [] as unknown[] }));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.values.has(name) ? { name, value: jar.values.get(name) } : undefined),
    set: (name: string, value: string, options: object) => void jar.set.push({ name, value, ...options }),
    delete: (cookie: string | { name: string }) => void jar.deleted.push(cookie),
  }),
}));

import { DELETE, GET, POST } from './route';
import { POST as REFRESH } from './refresh/route';

const ORIGIN = 'http://localhost:3001';
const fetchMock = vi.fn<typeof fetch>();
const token = (role = 'RIDER', expiresIn = 900) =>
  `h.${Buffer.from(JSON.stringify({ sub: 3, role, exp: Math.floor(Date.now() / 1000) + expiresIn })).toString('base64url')}.s`;
const tokens = (role?: string) => ({ accessToken: token(role), refreshToken: 'refresh-2', refreshExpiresInDays: 30 });
const ok = (data: unknown) => Response.json({ success: true, message: 'OK', data, meta: {} });
const refused = (status: number, message: string) =>
  Response.json({ success: false, error: { code: 'X', message, details: null }, meta: {} }, { status });
const call = (path: string, method: string, body?: object, headers: Record<string, string> = {}) =>
  new NextRequest(`${ORIGIN}${path}`, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) });
const cookie = (name: string) => (jar.set as SetCookie[]).find((c) => c.name === name);
const user = { id: 3, fullName: 'রহিম উদ্দিন', phone: '+8801711000003', email: null, role: 'RIDER' };
const allGone = ['bhorsha_token', 'bhorsha_user', { name: 'bhorsha_refresh', path: '/api/session' }];

beforeEach(() => {
  jar.values.clear();
  jar.set.length = 0;
  jar.deleted.length = 0;
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.unstubAllEnvs();
});

describe('POST /api/session', () => {
  it('keeps the tokens in httpOnly cookies and never sends them to the page', async () => {
    fetchMock.mockResolvedValue(ok({ ...tokens(), user }));
    const response = await POST(call('/api/session', 'POST', { phone: user.phone, password: 'x', role: 'ADMIN' }));
    const body = await response.json();
    expect(body).toMatchObject({ user, home: '/rider' });
    expect(body.expiresInSeconds).toBeGreaterThan(890);
    expect(JSON.stringify(body)).not.toContain('refresh-2');
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ phone: user.phone, password: 'x' });

    expect(cookie('bhorsha_token')).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/' });
    // Only the session routes ever get the refresh token.
    expect(cookie('bhorsha_refresh')).toMatchObject({
      value: 'refresh-2', httpOnly: true, sameSite: 'strict', path: '/api/session', maxAge: 30 * 86_400,
    });
    expect(cookie('bhorsha_user')).toMatchObject({ httpOnly: true, maxAge: 30 * 86_400 });
  });

  it('passes the refusal on, and refuses another site', async () => {
    fetchMock.mockResolvedValue(refused(401, 'Invalid phone or password'));
    const response = await POST(call('/api/session', 'POST', { phone: 'x', password: 'y' }));
    expect(response.status).toBe(401);
    expect(jar.set).toEqual([]);
    fetchMock.mockClear();
    expect((await POST(call('/api/session', 'POST', {}, { origin: 'https://evil.example' }))).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says that the server is starting when its host refuses the login', async () => {
    fetchMock.mockResolvedValue(new Response('Too Many Requests', { status: 429, headers: { 'content-type': 'text/plain' } }));
    const response = await POST(call('/api/session', 'POST', { phone: user.phone, password: 'x' }));
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe('SERVER_STARTING');
  });

  it('tells the API which client is asking only when both sides share a secret', async () => {
    fetchMock.mockImplementation(async () => refused(401, 'no'));
    const from = { 'x-forwarded-for': '203.0.113.9, 10.0.0.1', 'user-agent': 'Phone' };
    const sent = (n: number) => fetchMock.mock.calls[n][1]?.headers as Record<string, string>;
    await POST(call('/api/session', 'POST', {}, from));
    expect(sent(0)['user-agent']).toBe('Phone');
    expect(sent(0)).not.toHaveProperty('x-client-ip');
    vi.stubEnv('WEB_GATEWAY_SECRET', 'shared');
    await POST(call('/api/session', 'POST', {}, from));
    expect(sent(1)).toMatchObject({ 'x-client-ip': '203.0.113.9', 'x-gateway-secret': 'shared' });
    await POST(call('/api/session', 'POST', {}, { 'x-forwarded-for': 'not an address' }));
    expect(sent(2)).not.toHaveProperty('x-client-ip');
  });
});

describe('POST /api/session/refresh', () => {
  /** The route first asks whether the API is awake. */
  const awake = () => fetchMock.mockResolvedValueOnce(ok('Hello World!'));
  /** What the host of the API says for it while it sleeps. */
  const refusal = () => new Response('<!DOCTYPE html>', { status: 503, headers: { 'content-type': 'text/html' } });

  it('stores the new pair, with the role the token has now', async () => {
    jar.values.set('bhorsha_refresh', 'refresh-1');
    jar.values.set('bhorsha_user', JSON.stringify(user));
    awake().mockResolvedValueOnce(ok({ ...tokens('SUPPORT'), sessionId: 's' }));
    const response = await REFRESH(call('/api/session/refresh', 'POST'));
    expect(Object.keys(await response.json())).toEqual(['expiresInSeconds']);
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({ refreshToken: 'refresh-1' });
    expect(cookie('bhorsha_refresh')?.value).toBe('refresh-2');
    expect(JSON.parse(cookie('bhorsha_user')!.value)).toEqual({ ...user, role: 'SUPPORT' });
  });

  it('drops every cookie when the login is over, and says why', async () => {
    jar.values.set('bhorsha_refresh', 'refresh-1');
    awake().mockResolvedValueOnce(refused(401, 'Logged out: the password was changed'));
    const response = await REFRESH(call('/api/session/refresh', 'POST'));
    expect(response.status).toBe(401);
    expect((await response.json()).error.message).toBe('Logged out: the password was changed');
    expect(jar.deleted).toEqual(allGone);
  });

  it('keeps the login when the API is down or busy', async () => {
    jar.values.set('bhorsha_refresh', 'refresh-1');
    awake().mockRejectedValueOnce(new Error('ECONNREFUSED'));
    expect((await REFRESH(call('/api/session/refresh', 'POST'))).status).toBe(502);
    awake().mockResolvedValueOnce(refused(503, 'Busy'));
    expect((await REFRESH(call('/api/session/refresh', 'POST'))).status).toBe(502);
    expect(jar.deleted).toEqual([]);
  });

  it('does not give the token, which works once, to an API that sleeps', async () => {
    jar.values.set('bhorsha_refresh', 'refresh-1');
    const refresh = async () => (await (await REFRESH(call('/api/session/refresh', 'POST'))).json()).error.code;
    fetchMock.mockResolvedValueOnce(refusal());
    expect(await refresh()).toBe('SERVER_STARTING');

    const limit = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
    fetchMock.mockImplementationOnce(async (_url, init) => {
      init?.signal?.throwIfAborted();
      return ok('Hello World!');
    });
    expect(await refresh()).toBe('SERVER_STARTING');
    expect(limit).toHaveBeenCalledWith(5_000);
    limit.mockRestore();

    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    expect(await refresh()).toBe('BACKEND_UNREACHABLE');
    expect(fetchMock.mock.calls.map(([url, init]) => `${init?.method} ${new URL(String(url)).pathname}`)).toEqual(Array(3).fill('GET /api/v1'));
    expect(jar.deleted).toEqual([]);
  });

  it('lets the browser send the token again when the host refused the renewal itself', async () => {
    jar.values.set('bhorsha_refresh', 'refresh-1');
    awake().mockResolvedValueOnce(refusal());
    const response = await REFRESH(call('/api/session/refresh', 'POST'));
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe('SERVER_STARTING');
    expect(jar.deleted).toEqual([]);
  });

  it('is 401 without a refresh token, and refuses another site', async () => {
    expect((await REFRESH(call('/api/session/refresh', 'POST'))).status).toBe(401);
    jar.values.set('bhorsha_refresh', 'refresh-1');
    expect((await REFRESH(call('/api/session/refresh', 'POST', undefined, { 'sec-fetch-site': 'cross-site' }))).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET and DELETE /api/session', () => {
  it('logging out ends the session at the API and drops the cookies, even when the API is down', async () => {
    jar.values.set('bhorsha_token', token());
    fetchMock.mockRejectedValue(new Error('down'));
    expect((await DELETE(call('/api/session', 'DELETE'))).status).toBe(204);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/v1\/auth\/logout$/);
    expect(jar.deleted).toEqual(allGone);
  });

  it('says who is logged in from the token, not from the display cookie', async () => {
    jar.values.set('bhorsha_user', JSON.stringify({ ...user, role: 'ADMIN' }));
    expect(await (await GET()).json()).toEqual({ user: null });
    jar.values.set('bhorsha_token', token());
    expect(await (await GET()).json()).toEqual({ user });
  });
});
