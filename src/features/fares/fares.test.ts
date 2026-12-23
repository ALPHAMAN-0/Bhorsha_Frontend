import { describe, expect, it } from 'vitest';
import { fareChanges, fareFiltersToSearch, parseFareFilters } from './fares';

const rule = { baseTk: 30, perKmTk: 12, perMinTk: 0.5, shareDiscountPercent: 25 };
const form = { baseTk: '30', perKmTk: '12', perMinTk: '0.5', shareDiscountPercent: '25' };

describe('changing a fare rule', () => {
  it('sends only the prices that are different', () => {
    expect(fareChanges(rule, { ...form, perKmTk: '12.50' })).toEqual({ perKmTk: 12.5 });
    expect(fareChanges(rule, { ...form, perMinTk: '0' })).toEqual({ perMinTk: 0 });
  });

  it('sends nothing when a price is only written differently, or is empty', () => {
    expect(fareChanges(rule, { ...form, baseTk: '30.00', perMinTk: '' })).toEqual({});
  });
});

describe('earlier prices', () => {
  it('keep their filters in the address', () => {
    expect(fareFiltersToSearch({ page: 2, vehicleType: 'CAR' })).toBe('?vehicleType=CAR&page=2');
    expect(parseFareFilters(new URLSearchParams('vehicleType=TRUCK&page=0'))).toEqual({ page: 1, vehicleType: undefined });
  });
});
