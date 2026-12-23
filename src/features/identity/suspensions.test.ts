import { describe, expect, it } from 'vitest';
import { endedEarly } from './suspensions';
import type { Suspension } from './types';

const NOW = Date.parse('2026-12-24T10:00:00Z');
const suspension = (over: Partial<Suspension>): Suspension => ({
  id: 7,
  userId: 3,
  reason: 'STRIKES',
  strikeCount: 3,
  startsAt: '2026-12-20T10:00:00Z',
  endsAt: '2026-12-27T10:00:00Z',
  liftedAt: null,
  liftedReason: null,
  active: true,
  strikeIds: [1, 2, 3],
  ...over,
});

describe('endedEarly', () => {
  it('is null while it runs and after its full week', () => {
    expect(endedEarly(suspension({}), NOW)).toBeNull();
    expect(endedEarly(suspension({ active: false, endsAt: '2026-12-23T10:00:00Z' }), NOW)).toBeNull();
  });

  it('says what ended it before its time', () => {
    const lifted = { active: false, liftedAt: '2026-12-22T10:00:00Z' };
    expect(endedEarly(suspension({ ...lifted, liftedReason: 'APPEAL_ACCEPTED' }), NOW)).toBe('an appeal was accepted');
    expect(endedEarly(suspension({ ...lifted, liftedReason: 'STRIKE_REVOKED' }), NOW)).toBe('a strike was taken back');
    expect(endedEarly(suspension({ active: false }), NOW)).toBe('an Admin ended it');
  });
});
