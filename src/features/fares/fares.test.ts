import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { ApiError } from '@/lib/api/errors';
import { refusedFields } from '@/lib/forms/refused-fields';
import { exampleRide, fareChanges, fareFiltersToSearch, parseFareFilters } from './fares';
import { fareForm, overTheLimit } from './forms';

const rule = { baseTk: 30, perKmTk: 12, perMinTk: 0.5, shareDiscountPercent: 25, ceilingBaseTk: 40, ceilingPerKmTk: 18 };
const typed = { baseTk: '30', perKmTk: '12', perMinTk: '0.5', shareDiscountPercent: '25' };
const check = (change: Partial<typeof typed>) => z.safeParse(fareForm(rule), { ...typed, ...change });
const changes = (change: Partial<typeof typed>) => fareChanges(rule, z.parse(fareForm(rule), { ...typed, ...change }));

describe('changing a fare rule', () => {
  it('sends only the prices that are different, not one that is only written differently', () => {
    expect(changes({ perKmTk: '12.50' })).toEqual({ perKmTk: 12.5 });
    expect(changes({ perMinTk: '0' })).toEqual({ perMinTk: 0 });
    expect(changes({ baseTk: ' 30.00 ' })).toEqual({});
  });

  it('knows the legal limits and the limits of the API', () => {
    expect(check({ perKmTk: '18' }).success).toBe(true);
    const wrong = check({ baseTk: '40.01', perKmTk: '1.234', perMinTk: '-1', shareDiscountPercent: '100' });
    expect(Object.fromEntries(wrong.error?.issues.map((issue) => [issue.path[0], issue.message]) ?? [])).toEqual({
      baseTk: 'The legal limit is Tk 40',
      perKmTk: 'Type a number like 120 or 120.50',
      perMinTk: 'Type a number like 120 or 120.50',
      shareDiscountPercent: 'Type less than 100',
    });
  });

  it('puts a limit that only the API knew beside its price', () => {
    const refusal = new ApiError(409, 'CONFLICT', 'Fare is above the legal ceiling', [{ field: 'perKmTk', max: 17.5 }], 'r1');
    expect(refusedFields(overTheLimit(refusal), Object.keys(typed))).toEqual({ perKmTk: 'The legal limit is Tk 17.5' });
    const replaced = new ApiError(409, 'CONFLICT', 'This fare rule version was replaced by a newer one', { currentId: 9 });
    expect(overTheLimit(replaced)).toBe(replaced);
  });
});

describe('the example ride', () => {
  it('is the first kilometres, then each one after', () => {
    expect(exampleRide({ baseTk: 60, perKmTk: 25, shareDiscountPercent: 25 }, 2000)).toEqual({ restKm: 8, rest: 200, alone: 260, shared: 195 });
  });
});

describe('earlier prices', () => {
  it('keep their filters in the address', () => {
    expect(fareFiltersToSearch({ page: 2, vehicleType: 'CAR' })).toBe('?vehicleType=CAR&page=2');
    expect(parseFareFilters(new URLSearchParams('vehicleType=TRUCK&page=0'))).toEqual({ page: 1, vehicleType: undefined });
  });
});
