import { beforeEach, expect, it, vi } from 'vitest';
import { rememberToken } from '@/lib/api/keep-alive';
import { untilAwake } from '@/lib/api/wake';
import { logout } from './api';

const fetchMock = vi.fn<typeof fetch>();
const calls = () => fetchMock.mock.calls.map(([url, init]) => `${init?.method ?? 'GET'} ${url}`);

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

it('a logout renews the token first, so that the API can end the session, also on a slow line', async () => {
  fetchMock.mockImplementation(async (url) => {
    // The answer about the API takes 10 seconds, so it seems to be starting.
    if (url === '/api/awake') return new Promise((done) => setTimeout(done, 10_000, new Response(null, { status: 204 })));
    return url === '/api/session/refresh' ? Response.json({ expiresInSeconds: 900 }) : new Response(null, { status: 204 });
  });
  rememberToken(-60);
  const question = untilAwake();
  await vi.advanceTimersByTimeAsync(4_000);
  await logout();
  expect(calls()).toEqual(['GET /api/awake', 'POST /api/session/refresh', 'DELETE /api/session']);
  await vi.advanceTimersByTimeAsync(6_000);
  await question;
});

it('a logout deletes the cookies also when the token cannot be renewed', async () => {
  fetchMock.mockImplementation(async (url) =>
    url === '/api/session/refresh'
      ? Response.json({ success: false, error: { code: 'SERVER_STARTING', message: 'Starting', details: null }, meta: {} }, { status: 503 })
      : new Response(null, { status: 204 }),
  );
  rememberToken(-60);
  await logout();
  expect(calls()).toEqual(['POST /api/session/refresh', 'DELETE /api/session']);
});
