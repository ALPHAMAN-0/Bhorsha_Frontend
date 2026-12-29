import { describe, expect, it } from 'vitest';
import { parse } from 'zod/mini';
import { accountForm } from '@/features/identity/forms';
import type { User } from '@/features/identity/types';
import { assignableRoles, parseUserFilters, userChanges, userFiltersToSearch } from './filters';

const user: User = {
  id: 5,
  fullName: 'Rahim Uddin',
  phone: '+8801711000005',
  email: 'rahim@example.com',
  role: 'RIDER',
  isActive: true,
  suspendedUntil: null,
  createdAt: '2026-12-21T17:41:22.279Z',
  updatedAt: '2026-12-21T17:41:22.279Z',
};

describe('user filters', () => {
  it('round-trips through the address and drops unknown words', () => {
    const filters = parseUserFilters(new URLSearchParams('role=DRIVER&status=SUSPENDED&page=2'));
    expect(filters).toEqual({ page: 2, limit: 20, role: 'DRIVER', status: 'SUSPENDED' });
    expect(userFiltersToSearch(filters)).toBe('?role=DRIVER&status=SUSPENDED&page=2');
    expect(userFiltersToSearch(parseUserFilters(new URLSearchParams('role=BOSS&status=x&page=0')))).toBe('');
  });
});

describe('assignableRoles', () => {
  it('never offers a change the API refuses', () => {
    expect(assignableRoles(user, 1)).toEqual(['RIDER', 'SUPPORT', 'ADMIN']);
    expect(assignableRoles({ id: 8, role: 'DRIVER' }, 1)).toEqual([]);
    expect(assignableRoles({ id: 1, role: 'ADMIN' }, 1)).toEqual([]);
  });
});

describe('userChanges', () => {
  const form = { fullName: user.fullName, email: 'rahim@example.com', role: user.role };
  const checked = (typed: Partial<typeof form>) => parse(accountForm, { ...form, ...typed });
  it('sends nothing when nothing changed', () => {
    expect(userChanges(user, checked({ fullName: ' Rahim Uddin ', email: ' RAHIM@example.com' }))).toEqual({});
  });
  it('sends only what changed, and null to remove the email', () => {
    expect(userChanges(user, checked({ email: ' ' }))).toEqual({ email: null });
    expect(userChanges({ ...user, email: null }, checked({ email: '' }))).toEqual({});
    expect(userChanges(user, checked({ fullName: 'Rahim', role: 'SUPPORT' }))).toEqual({ fullName: 'Rahim', role: 'SUPPORT' });
  });
});
