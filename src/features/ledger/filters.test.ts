import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { DAY_MS, dhakaDay } from '@/features/ops/dates';
import { ApiError } from '@/lib/api/errors';
import { refusedFields } from '@/lib/forms/refused-fields';
import { overTheRest, parsePaymentFilters, paymentFiltersToSearch, refundableTk } from './filters';
import { checkDayForm, refundForm } from './forms';

const params = (query: string) => new URLSearchParams(query);

describe('payment filters', () => {
  it('reads the address and writes the same one back', () => {
    const filters = parsePaymentFilters(params('status=SUCCEEDED&purpose=DRIVER_DUES&page=3'));
    expect(filters).toEqual({ page: 3, limit: 20, status: 'SUCCEEDED', purpose: 'DRIVER_DUES' });
    expect(paymentFiltersToSearch(filters)).toBe('?status=SUCCEEDED&purpose=DRIVER_DUES&page=3');
  });

  it('ignores what the API would refuse', () => {
    expect(parsePaymentFilters(params('status=PAID&purpose=x&page=-1'))).toEqual({ page: 1, limit: 20, status: undefined, purpose: undefined });
    expect(paymentFiltersToSearch(parsePaymentFilters(params('')))).toBe('');
  });
});

describe('refunds', () => {
  const payment = { status: 'SUCCEEDED' as const, amountTk: 143.33, refundedTk: 43.33 };

  it('only what is left of a successful payment can go back', () => {
    expect(refundableTk(payment)).toBe(100);
    for (const status of ['PENDING', 'FAILED', 'EXPIRED', 'REFUNDED'] as const) expect(refundableTk({ ...payment, status })).toBe(0);
  });

  const refund = (typed: Partial<Record<'amountTk' | 'reason' | 'caseId', string>>, left = 100) => {
    const result = z.safeParse(refundForm(left), { amountTk: '100', reason: 'The ride was shorter', caseId: '', ...typed });
    return result.success ? result.data : Object.fromEntries(result.error.issues.map(({ path, message }) => [path[0], message]));
  };

  it('checks the form before it is sent', () => {
    expect(refund({ amountTk: ' 0.01 ', caseId: '#12' })).toEqual({ amountTk: 0.01, reason: 'The ride was shorter', caseId: 12 });
    expect(refund({ amountTk: '100.01' })).toEqual({ amountTk: 'At most Tk 100 can still be refunded' });
    expect(refund({ amountTk: '0', reason: 'no', caseId: 'x' })).toEqual({
      amountTk: 'Type more than 0',
      reason: 'Write at least 3 letters',
      caseId: 'Type a number like 48',
    });
    for (const bad of ['', '-5', '1.234', '1e3', 'ten', '1,000']) expect(refund({ amountTk: bad }, 5000)).toEqual({ amountTk: 'Type a number like 120 or 120.50' });
  });

  it('puts what the API says is left beside the amount', () => {
    const quicker = new ApiError(409, 'CONFLICT', 'At most Tk 20 of this payment can still be refunded');
    expect(refusedFields(overTheRest(quicker), ['amountTk', 'reason'])).toEqual({ amountTk: 'At most Tk 20 of this payment can still be refunded' });
    const over = new ApiError(409, 'CONFLICT', 'Only a successful payment can be refunded; this one is REFUNDED');
    expect(overTheRest(over)).toBe(over);
  });
});

describe('checking a day again', () => {
  const day = (offset: number) => dhakaDay(Date.now() + offset * DAY_MS);
  const problem = (date: string) => z.safeParse(checkDayForm, { date }).error?.issues.map(({ message }) => message);

  it('takes a day of the last two years, up to today', () => {
    expect(problem(day(0))).toBeUndefined();
    expect(problem(day(-732))).toBeUndefined();
    expect(problem(day(1))).toEqual(['This day has not begun yet']);
    expect(problem(day(-733))).toEqual(['Choose a day from the last 2 years']);
    expect(problem('')).toEqual(['Choose a day']);
  });
});
