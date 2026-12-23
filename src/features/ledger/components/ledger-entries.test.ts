import { describe, expect, it } from 'vitest';
import { entryMeaning } from './ledger-entries';

const entry = (kind: string, account: string, memo: string | null = null) => entryMeaning({ kind, account, memo });

describe('entryMeaning', () => {
  it('says what the same event means to each side', () => {
    expect(entry('CANCELLATION_FEE', 'RIDER_DUES')).toBe('Late cancellation fee');
    expect(entry('CANCELLATION_FEE', 'DRIVER_EARNINGS')).toBe('Cancellation fee from a rider');
    expect(entry('CREDIT_USED', 'RIDER_CREDIT')).toBe('Ride credit used for a fare');
    expect(entry('CREDIT_USED', 'DRIVER_DUES')).toBe('Part of a fare paid with ride credit');
  });

  it('tells the commission from the share of an earlier driver', () => {
    expect(entry('CASH_FARE', 'DRIVER_DUES')).toBe('Commission on a cash fare');
    expect(entry('CASH_FARE', 'DRIVER_EARNINGS')).toBe('Your part of a fare another driver collected');
  });

  it('shows the memo, or the plain word, for an event it does not know', () => {
    expect(entry('NEW_KIND', 'RIDER_CREDIT', 'Goodwill')).toBe('Goodwill');
    expect(entry('NEW_KIND', 'RIDER_CREDIT')).toBe('New kind');
  });
});
