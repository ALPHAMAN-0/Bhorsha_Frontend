import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { PAYMENT_PURPOSES, PAYMENT_STATUSES, type Payment, type PaymentFilters } from './types';

export const PAYMENT_PAGE_SIZE = 20;

export function parsePaymentFilters(params: ParamSource): PaymentFilters {
  return {
    page: positiveInt(params.get('page')) ?? 1,
    limit: PAYMENT_PAGE_SIZE,
    status: oneOf(params.get('status'), PAYMENT_STATUSES),
    purpose: oneOf(params.get('purpose'), PAYMENT_PURPOSES),
  };
}

export function paymentFiltersToSearch(filters: PaymentFilters): string {
  return toSearch({ status: filters.status, purpose: filters.purpose, page: filters.page === 1 ? undefined : filters.page });
}

/** What can still be given back, in Tk. The API refunds only a payment that succeeded. */
export function refundableTk(payment: Pick<Payment, 'status' | 'amountTk' | 'refundedTk'>): number {
  if (payment.status !== 'SUCCEEDED') return 0;
  // Tk have two decimals: 143.33 - 43.33 must be 100, not 100.00000000000001.
  return Math.max(0, Math.round((payment.amountTk - payment.refundedTk) * 100) / 100);
}

/** Why an amount cannot be refunded, or null. */
export function refundProblem(amount: string, refundable: number): string | null {
  if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) return 'Enter an amount in Tk, with at most 2 decimals.';
  const value = Number(amount);
  if (value < 0.01) return 'Enter at least Tk 0.01.';
  return value > refundable ? `At most Tk ${refundable} can still be refunded.` : null;
}

/** Today or any other instant as a Dhaka calendar day: 2026-12-24. */
export function dhakaDay(at: number = Date.now()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(at);
}

/** 2026-12-23 -> 23 Dec 2026 */
export function formatDay(day: string): string {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}

/** What each kind of mismatch means, in an officer's words. The API's `detail` adds the figures. */
const MISMATCH: Record<string, string> = {
  PAID_HERE_NOT_AT_PROVIDER: 'We recorded it as paid, bKash did not',
  PAID_AT_PROVIDER_NOT_HERE: 'bKash took the money, we did not record it',
  AMOUNT_DIFFERS: 'The amounts differ',
  PROVIDER_UNREACHABLE: 'bKash did not answer',
  STUCK_PENDING: 'Waiting for bKash for too long',
  MISSING_IN_LEDGER: 'Paid, but not in the ledger',
  LEDGER_WITHOUT_PAYMENT: 'In the ledger without a payment',
  REFUND_MISSING_IN_LEDGER: 'A refund is not in the ledger',
  STUCK_REFUND: 'A refund bKash left unclear',
  GATEWAY_BALANCE: 'The bKash balance does not add up',
};

export const mismatchMeaning = (type: string): string => MISMATCH[type] ?? type;
