import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from './proxy';

const token = (role: string, expiresIn: number) =>
  `h.${Buffer.from(JSON.stringify({ sub: 3, role, exp: Math.floor(Date.now() / 1000) + expiresIn })).toString('base64url')}.s`;
const profile = (role: string) => encodeURIComponent(JSON.stringify({ id: 3, fullName: 'R', phone: '', email: null, role }));
const visit = (path: string, cookies: Record<string, string> = {}) => {
  const response = proxy(
    new NextRequest(`http://localhost:3001${path}`, {
      headers: { cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ') },
    }),
  );
  const to = response.headers.get('location');
  return to ? to.replace('http://localhost:3001', '') : 'shown';
};

describe('proxy', () => {
  it('sends a visitor to the login page and back afterwards', () => {
    expect(visit('/rider/rides?page=2')).toBe('/login?next=%2Frider%2Frides%3Fpage%3D2');
    expect(visit('/')).toBe('shown');
    expect(visit('/report-problem?ride=13')).toBe('/login?next=%2Freport-problem%3Fride%3D13');
  });

  it('sends a visitor of the ops console to the login page of the staff', () => {
    expect(visit('/ops/users?role=DRIVER')).toBe('/login/staff?next=%2Fops%2Fusers%3Frole%3DDRIVER');
    expect(visit('/login/staff')).toBe('shown');
    expect(visit('/register/driver')).toBe('shown');
  });

  it('shows the login form to someone whose login the API ended, whatever the cookies say', () => {
    expect(visit('/login?reason=expired&next=%2Frider', { bhorsha_token: token('RIDER', 600) })).toBe('shown');
    expect(visit('/login/staff?reason=expired&next=%2Fops', { bhorsha_token: token('ADMIN', 600) })).toBe('shown');
  });

  it('keeps people in their own area', () => {
    expect(visit('/report-problem', { bhorsha_token: token('DRIVER', 600) })).toBe('shown');
    expect(visit('/ops', { bhorsha_token: token('RIDER', 600) })).toBe('/rider');
    expect(visit('/ops/users', { bhorsha_token: token('SUPPORT', 600) })).toBe('/ops');
    expect(visit('/login', { bhorsha_token: token('RIDER', 600) })).toBe('/rider');
    expect(visit('/login/staff', { bhorsha_token: token('SUPPORT', 600) })).toBe('/ops');
    expect(visit('/register/driver', { bhorsha_token: token('DRIVER', 600) })).toBe('/driver');
    expect(visit('/account', { bhorsha_token: token('RIDER', 600) })).toBe('shown');
  });

  it('still opens the page after the 15-minute token: the page renews it', () => {
    expect(visit('/rider', { bhorsha_user: profile('RIDER') })).toBe('shown');
    expect(visit('/rider', { bhorsha_token: token('RIDER', -5), bhorsha_user: profile('RIDER') })).toBe('shown');
    expect(visit('/ops', { bhorsha_user: profile('RIDER') })).toBe('/rider');
    expect(visit('/rider', { bhorsha_user: 'broken' })).toBe('/login?next=%2Frider');
  });
});
