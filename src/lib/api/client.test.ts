import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './client';

const fetchMock = vi.fn<typeof fetch>();
const keyOf = (call: number) => (fetchMock.mock.calls[call][1]?.headers as Record<string, string>)['Idempotency-Key'];
const ok = (data: unknown) => Response.json({ success: true, message: 'OK', data, meta: {} });
const failed = (status: number, message: string) =>
  Response.json({ success: false, error: { code: 'X', message, details: null }, meta: {} }, { status });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('api client', () => {
  it('sends an idempotency key with writes, never with reads', async () => {
    fetchMock.mockImplementation(async () => ok({ id: 1 }));
    await api.get('/rides/1');
    await api.post('/rides', { a: 1 });
    await api.post('/rides', { a: 1 });
    expect(keyOf(0)).toBeUndefined();
    expect(keyOf(1)).toMatch(/^[!-~]{1,255}$/);
    expect(keyOf(2)).not.toBe(keyOf(1));
  });

  it('repeats the key after a lost answer, so the retry cannot book twice', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('network')).mockResolvedValueOnce(ok({ id: 1 }));
    await expect(api.post('/rides', { b: 1 })).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    await api.post('/rides', { b: 1 });
    expect(keyOf(1)).toBe(keyOf(0));
  });

  it('keeps the key on a 5xx and while the first try is still running', async () => {
    fetchMock
      .mockResolvedValueOnce(failed(502, 'Bad gateway'))
      .mockResolvedValueOnce(failed(409, 'A request with this Idempotency-Key is still running: wait for its answer, then retry'))
      .mockResolvedValueOnce(ok({ id: 1 }));
    await expect(api.post('/rides', { c: 1 })).rejects.toMatchObject({ status: 502 });
    await expect(api.post('/rides', { c: 1 })).rejects.toMatchObject({ status: 409 });
    await api.post('/rides', { c: 1 });
    expect(keyOf(1)).toBe(keyOf(0));
    expect(keyOf(2)).toBe(keyOf(0));
  });

  it('uses a new key after a clear refusal', async () => {
    fetchMock.mockResolvedValueOnce(failed(409, 'You already have a live ride')).mockResolvedValueOnce(ok({ id: 1 }));
    await expect(api.post('/rides', { d: 1 })).rejects.toMatchObject({ status: 409 });
    await api.post('/rides', { d: 1 });
    expect(keyOf(1)).not.toBe(keyOf(0));
  });
});
