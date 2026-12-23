import { describe, expect, it } from 'vitest';
import { parsePaymentFilters, paymentFiltersToSearch, refundableTk, refundProblem } from './filters';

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

  it('checks the amount before it is sent', () => {
    expect(refundProblem('100', 100)).toBeNull();
    expect(refundProblem(' 0.01 ', 100)).toBeNull();
    expect(refundProblem('100.01', 100)).toBe('At most Tk 100 can still be refunded.');
    for (const bad of ['', '-5', '1.234', '1e3', 'ten', '1,000']) expect(refundProblem(bad, 5000)).toMatch(/2 decimals/);
    expect(refundProblem('0', 100)).toMatch(/at least/);
  });
});
