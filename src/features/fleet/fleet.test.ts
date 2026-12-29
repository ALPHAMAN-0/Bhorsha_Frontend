import { describe, expect, it } from 'vitest';
import { safeParse } from 'zod/mini';
import { driverFiltersToSearch, parseDriverFilters } from './filters';
import { decideForm } from './forms';

describe('driver filters', () => {
  it('round-trips through the address and drops unknown words', () => {
    const filters = parseDriverFilters(new URLSearchParams('list=PAPERS&page=2'));
    expect(filters).toEqual({ list: 'PAPERS', page: 2 });
    expect(driverFiltersToSearch(filters)).toBe('?list=PAPERS&page=2');
    expect(driverFiltersToSearch(parseDriverFilters(new URLSearchParams('list=ALL&page=-1')))).toBe('');
  });
});

describe('the decision on a driver', () => {
  const decide = (verification: string, rejectionReason: string) => safeParse(decideForm, { verification, rejectionReason });

  it('needs a reason only to refuse someone', () => {
    expect(decide('VERIFIED', '').success).toBe(true);
    const refused = decide('REJECTED', '   ');
    expect(refused.error?.issues).toMatchObject([{ path: ['rejectionReason'], message: 'Write the reason: the driver sees it' }]);
    expect(decide('REJECTED', ' The licence has expired ').data?.rejectionReason).toBe('The licence has expired');
  });

  it('stops at the length the API takes', () => {
    expect(decide('REJECTED', 'a'.repeat(1000)).success).toBe(true);
    expect(decide('REJECTED', 'a'.repeat(1001)).success).toBe(false);
  });
});
