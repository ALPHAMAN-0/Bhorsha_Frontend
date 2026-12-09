import { describe, expect, it } from 'vitest';
import { forbiddenOrigin, isSameOriginRequest, isStateChanging } from './same-origin';

const OWN = 'https://ops.example.com';
const h = (init: Record<string, string>) => new Headers(init);

describe('isSameOriginRequest', () => {
  it('passes a request with no browser origin headers', () => {
    expect(isSameOriginRequest(h({}), OWN)).toBe(true);
  });

  it('passes a same-origin browser request', () => {
    expect(isSameOriginRequest(h({ origin: OWN, 'sec-fetch-site': 'same-origin' }), OWN)).toBe(true);
  });

  it('refuses Sec-Fetch-Site cross-site, whatever the case, even with a matching Origin', () => {
    expect(isSameOriginRequest(h({ 'sec-fetch-site': 'cross-site' }), OWN)).toBe(false);
    expect(isSameOriginRequest(h({ 'sec-fetch-site': ' Cross-Site ', origin: OWN }), OWN)).toBe(false);
  });

  it('refuses an Origin that differs in host, scheme or port', () => {
    expect(isSameOriginRequest(h({ origin: 'https://evil.example' }), OWN)).toBe(false);
    expect(isSameOriginRequest(h({ origin: 'http://ops.example.com' }), OWN)).toBe(false);
    expect(isSameOriginRequest(h({ origin: 'https://ops.example.com:8443' }), OWN)).toBe(false);
    expect(isSameOriginRequest(h({ origin: 'https://ops.example.com.evil.example' }), OWN)).toBe(false);
  });

  it('refuses the null origin and a malformed one', () => {
    expect(isSameOriginRequest(h({ origin: 'null' }), OWN)).toBe(false);
    expect(isSameOriginRequest(h({ origin: 'not a url' }), OWN)).toBe(false);
  });

  it('allows a same-site request whose origin matches', () => {
    expect(isSameOriginRequest(h({ 'sec-fetch-site': 'same-site', origin: OWN }), OWN)).toBe(true);
  });

  it('accepts the public host behind a proxy that rewrites the own origin', () => {
    const internal = 'http://localhost:3001';
    expect(isSameOriginRequest(h({ origin: 'http://localhost:3001' }), internal)).toBe(true);
    expect(isSameOriginRequest(h({ origin: 'http://ops.example.com', 'x-forwarded-host': 'ops.example.com' }), internal)).toBe(true);
    expect(isSameOriginRequest(h({ origin: 'http://evil.example', 'x-forwarded-host': 'ops.example.com' }), internal)).toBe(false);
  });
});

describe('isStateChanging', () => {
  it('treats reads as safe and everything else as state-changing', () => {
    for (const m of ['GET', 'head', 'OPTIONS']) expect(isStateChanging(m)).toBe(false);
    for (const m of ['POST', 'PUT', 'patch', 'DELETE']) expect(isStateChanging(m)).toBe(true);
  });
});

describe('forbiddenOrigin', () => {
  it('is a 403 envelope', async () => {
    const response = forbiddenOrigin();
    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe('FORBIDDEN');
  });
});
