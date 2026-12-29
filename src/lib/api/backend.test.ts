import { afterEach, describe, expect, it, vi } from 'vitest';
import { callBackend } from './backend';

const call = () => callBackend(new Request('https://ride.example'), '/sos', { method: 'POST' });
const answers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => vi.unstubAllGlobals());

describe('callBackend', () => {
  it('counts the web page of a host as no answer: the API behind it is starting, or down', async () => {
    answers(new Response('<!DOCTYPE html><title>502</title>', { status: 502, headers: { 'content-type': 'text/html; charset=utf-8' } }));
    expect(await call()).toBeNull();
  });

  it('says that the API is starting when its host refuses the call', async () => {
    const page = { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'x-render-routing': 'hibernate-pending-wake' } };
    const text = { status: 429, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-render-routing': 'hibernate-rate-limited' } };
    for (const refusal of [new Response('<!DOCTYPE html>', page), new Response('Too Many Requests', text)]) {
      answers(refusal);
      const response = await call();
      expect(response?.status).toBe(503);
      expect((await response?.json()).error.code).toBe('SERVER_STARTING');
    }
  });

  it('gives back what the API itself says, also a 503', async () => {
    const error = { code: 'SOS_ALERT_FAILED', message: 'The SOS alert could not be sent. Call 999 now.', details: null };
    answers(Response.json({ success: false, error, meta: {} }, { status: 503 }));
    expect(await (await call())?.json()).toMatchObject({ error });
  });

  it('gives back a 429 of the API with how long to wait', async () => {
    const error = { code: 'TOO_MANY_REQUESTS', message: 'Too many tries', details: { retryAfterSeconds: 60 } };
    answers(Response.json({ success: false, error, meta: {} }, { status: 429 }));
    const response = await call();
    expect(response?.status).toBe(429);
    expect(await response?.json()).toMatchObject({ error });
  });
});
