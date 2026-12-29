import { describe, expect, it, vi } from 'vitest';
import { nativeFetch } from './phoneFetch';

const answering = (status: number, data: unknown) => ({
  request: vi.fn(async () => ({ status, data, headers: {}, url: '' })),
});

describe('a call made by the phone', () => {
  it('sends the same method, headers and body', async () => {
    const http = answering(200, { data: { ok: true } });
    const response = await nativeFetch(
      'https://api.test/drivers/me/location',
      {
        method: 'PUT',
        headers: { Authorization: 'Bearer jwt' },
        body: '{"lat":23.79}',
      },
      http,
    );
    expect(http.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://api.test/drivers/me/location',
        method: 'PUT',
        headers: { authorization: 'Bearer jwt' },
        data: { lat: 23.79 },
      }),
    );
    expect(await response.json()).toEqual({ data: { ok: true } });
  });

  it('keeps the status of a refusal, and of an answer without content', async () => {
    const refused = await nativeFetch('u', {}, answering(429, { error: {} }));
    expect(refused.ok).toBe(false);
    expect(refused.status).toBe(429);
    const empty = await nativeFetch('u', {}, answering(204, ''));
    expect(empty.status).toBe(204);
  });
});
