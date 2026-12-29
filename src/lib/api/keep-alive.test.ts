import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn<typeof fetch>();
const refreshed = (seconds = 900) => Response.json({ expiresInSeconds: seconds });
const refused = (message: string) =>
  Response.json({ success: false, error: { code: 'UNAUTHORIZED', message, details: null }, meta: {} }, { status: 401 });
const urls = () => fetchMock.mock.calls.map(([url]) => String(url));

/** A browser's storage and Web Locks, enough for this module. */
class MemoryStorage {
  private readonly map = new Map<string, string>();
  getItem = (key: string) => this.map.get(key) ?? null;
  setItem = (key: string, value: string) => void this.map.set(key, value);
  removeItem = (key: string) => void this.map.delete(key);
}
function fakeLocks() {
  let queue: Promise<unknown> = Promise.resolve();
  return {
    request: <T,>(_name: string, work: () => Promise<T>) => {
      const mine = queue.then(work, work);
      queue = mine.catch(() => undefined);
      return mine;
    },
  };
}

/** A fresh copy of the module is a new tab: storage and locks are shared, memory is not. */
async function openTab() {
  vi.resetModules();
  return import('./keep-alive');
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.useFakeTimers({ now: new Date('2026-12-24T10:00:00Z') });
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('window', { localStorage: new MemoryStorage(), sessionStorage: new MemoryStorage() });
  vi.stubGlobal('navigator', { locks: fakeLocks() });
});

describe('sessionFetch', () => {
  it('does not renew a token that is still good, nor anything for a visitor', async () => {
    const tab = await openTab();
    fetchMock.mockImplementation(async () => Response.json({}));
    await tab.sessionFetch('/api/v1/zone-rules/active');
    tab.rememberToken(900);
    await tab.sessionFetch('/api/v1/rides/my');
    expect(urls()).toEqual(['/api/v1/zone-rules/active', '/api/v1/rides/my']);
  });

  it('renews before the token runs out, once for many calls at the same time', async () => {
    const tab = await openTab();
    tab.rememberToken(900);
    vi.advanceTimersByTime(20 * 60_000);
    fetchMock.mockImplementation(async (url) => (String(url).endsWith('/refresh') ? refreshed() : Response.json({})));
    await Promise.all([1, 2, 3, 4].map((n) => tab.sessionFetch(`/api/v1/rides/${n}`)));
    expect(urls().filter((url) => url === '/api/session/refresh')).toHaveLength(1);
    expect(urls()[0]).toBe('/api/session/refresh');
    expect(urls()).toHaveLength(5);
  });

  it('two tabs share one renewal: a refresh token used twice would end the login', async () => {
    const first = await openTab();
    first.rememberToken(900);
    const second = await openTab();
    vi.advanceTimersByTime(20 * 60_000);
    fetchMock.mockImplementation(async (url) => (String(url).endsWith('/refresh') ? refreshed() : Response.json({})));
    await Promise.all([first.sessionFetch('/api/v1/a'), second.sessionFetch('/api/v1/b')]);
    expect(urls().filter((url) => url === '/api/session/refresh')).toHaveLength(1);
  });

  it('after a 401 it renews once and repeats the call with the same body', async () => {
    const tab = await openTab();
    tab.rememberToken(900);
    fetchMock.mockResolvedValueOnce(refused('Token expired')).mockResolvedValueOnce(refreshed()).mockResolvedValueOnce(Response.json({ ok: 1 }));
    const response = await tab.sessionFetch('/api/v1/rides', { method: 'POST', body: '{"a":1}' });
    expect(response.status).toBe(200);
    expect(urls()).toEqual(['/api/v1/rides', '/api/session/refresh', '/api/v1/rides']);
    expect(fetchMock.mock.calls[2][1]).toMatchObject({ method: 'POST', body: '{"a":1}' });
  });

  it('gives back the 401 when the login is over, and keeps the reason for the login page', async () => {
    const tab = await openTab();
    tab.rememberToken(900);
    fetchMock.mockImplementation(async () => refused('Logged out: the password was changed'));
    expect((await tab.sessionFetch('/api/v1/rides/my')).status).toBe(401);
    expect(urls()).toEqual(['/api/v1/rides/my', '/api/session/refresh']);
    expect(tab.loggedOutReason()).toBe('Logged out: the password was changed');
    tab.rememberToken(900); // logged in again
    expect(tab.loggedOutReason()).toBeNull();
  });

  it('a lost connection or a busy API while renewing is an error, not a logout', async () => {
    const tab = await openTab();
    tab.rememberToken(10);
    fetchMock.mockRejectedValueOnce(new TypeError('network'));
    await expect(tab.sessionFetch('/api/v1/rides/my')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    fetchMock.mockResolvedValueOnce(Response.json({ error: { code: 'BAD_GATEWAY', message: 'Try again' } }, { status: 502 }));
    await expect(tab.sessionFetch('/api/v1/rides/my')).rejects.toMatchObject({ status: 502 });
    fetchMock.mockResolvedValueOnce(refreshed()).mockResolvedValueOnce(Response.json({}));
    expect((await tab.sessionFetch('/api/v1/rides/my')).status).toBe(200);
  });

  it('while the API seems to be starting, reads wait, but what a user has pressed is tried', async () => {
    const tab = await openTab();
    const wake = await import('./wake');
    tab.rememberToken(900);
    vi.advanceTimersByTime(20 * 60_000);
    // The question about the API gets no answer, as on a very slow line.
    fetchMock.mockImplementation(async (url) => {
      if (String(url) === '/api/awake') return new Promise<Response>(() => {});
      return String(url).endsWith('/refresh') ? refreshed() : Response.json({});
    });
    void wake.untilAwake();
    await vi.advanceTimersByTimeAsync(3_000);
    expect(wake.apiStart.isStarting()).toBe(true);
    await expect(tab.sessionFetch('/api/v1/rides/my')).rejects.toMatchObject({ code: 'SERVER_STARTING' });
    expect(urls()).toEqual(['/api/awake']);
    expect((await tab.sessionFetch('/api/v1/sos', { method: 'POST' }, true)).ok).toBe(true);
    expect(urls()).toEqual(['/api/awake', '/api/session/refresh', '/api/v1/sos']);
  });

  it('works without Web Locks and without storage, one renewal per tab', async () => {
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', {});
    const tab = await openTab();
    tab.rememberToken(10);
    fetchMock.mockImplementation(async (url) => (String(url).endsWith('/refresh') ? refreshed() : Response.json({})));
    await Promise.all([tab.sessionFetch('/api/v1/a'), tab.sessionFetch('/api/v1/b')]);
    expect(urls().filter((url) => url === '/api/session/refresh')).toHaveLength(1);
  });
});
