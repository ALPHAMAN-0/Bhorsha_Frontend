import { describe, expect, it } from 'vitest';
import {
  appealBlock,
  appealFiltersToSearch,
  expiryFromDay,
  latestExpiry,
  parseAppealFilters,
  parseStrikeFilters,
  strikeFiltersToSearch,
  strikeState,
} from './strikes';
import type { AppealWithStrike } from './types';

const params = (query: string) => new URLSearchParams(query);
const ISSUED = '2026-12-01T10:00:00.000Z';

describe('filters', () => {
  it('keeps a strike filter in the address', () => {
    expect(parseStrikeFilters(params('userId=5&status=REVOKED'))).toEqual({ userId: 5, status: 'REVOKED' });
    expect(strikeFiltersToSearch({ userId: 5, status: 'REVOKED' })).toBe('?userId=5&status=REVOKED');
    expect(parseStrikeFilters(params('userId=abc&status=EXPIRED'))).toEqual({ userId: undefined, status: undefined });
  });

  it('shows the waiting appeals unless asked otherwise', () => {
    expect(parseAppealFilters(params(''))).toEqual({ status: 'PENDING' });
    expect(appealFiltersToSearch({ status: 'PENDING' })).toBe('');
    expect(parseAppealFilters(params(appealFiltersToSearch({ status: 'ALL' })))).toEqual({ status: 'ALL' });
  });
});

describe('strikeState', () => {
  const now = Date.parse('2026-12-24T00:00:00Z');
  it('tells an expired strike from one that counts', () => {
    expect(strikeState({ status: 'ACTIVE', expires_at: '2026-12-24T00:00:01Z' }, now)).toBe('ACTIVE');
    expect(strikeState({ status: 'ACTIVE', expires_at: '2026-12-24T00:00:00Z' }, now)).toBe('EXPIRED');
    expect(strikeState({ status: 'REVOKED', expires_at: '2026-01-01T00:00:00Z' }, now)).toBe('REVOKED');
  });
});

describe('expiryFromDay', () => {
  it('is the end of the day in Dhaka', () => expect(expiryFromDay('2026-12-31', ISSUED)).toBe('2026-12-31T17:59:59.000Z'));

  it('never passes 90 days, which the API would refuse', () => {
    const last = new Date(latestExpiry(ISSUED)).toISOString();
    expect(last).toBe('2027-03-01T10:00:00.000Z');
    expect(expiryFromDay('2027-03-01', ISSUED)).toBe(last);
  });
});

describe('appealBlock', () => {
  const appeal = { strike: { issued_by: 2, user_id: 5 } } as AppealWithStrike;
  it('keeps the issuer and the struck user out', () => {
    expect(appealBlock(appeal, 2)).toMatch(/You issued/);
    expect(appealBlock(appeal, 5)).toMatch(/against you/);
    expect(appealBlock(appeal, 1)).toBeNull();
  });
});
