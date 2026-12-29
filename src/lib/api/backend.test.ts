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

  it('gives back what the API itself says, also a 503', async () => {
    const error = { code: 'SOS_ALERT_FAILED', message: 'The SOS alert could not be sent. Call 999 now.', details: null };
    answers(Response.json({ success: false, error, meta: {} }, { status: 503 }));
    expect(await (await call())?.json()).toMatchObject({ error });
  });
});
