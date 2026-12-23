import { describe, expect, it } from 'vitest';
import { idempotencyKeyFor, settleIdempotencyKey } from './idempotency';

const BOOK = 'POST /api/v1/rides {"dest_lat":23.79}';

describe('idempotency keys', () => {
  it('repeats the key while the action has no clear answer', () => {
    const first = idempotencyKeyFor(BOOK);
    expect(first).toMatch(/^[!-~]{1,255}$/);
    expect(idempotencyKeyFor(BOOK)).toBe(first);
    settleIdempotencyKey(BOOK);
  });

  it('uses a new key once the API has answered', () => {
    const first = idempotencyKeyFor(BOOK);
    settleIdempotencyKey(BOOK);
    const second = idempotencyKeyFor(BOOK);
    expect(second).not.toBe(first);
    settleIdempotencyKey(BOOK);
  });

  it('keeps different actions apart', () => {
    const other = BOOK.replace('23.79', '23.80');
    expect(idempotencyKeyFor(BOOK)).not.toBe(idempotencyKeyFor(other));
    settleIdempotencyKey(BOOK);
    settleIdempotencyKey(other);
  });

  it('forgets an unanswered key after two minutes, so the same trip can be booked again later', () => {
    const start = 1_000_000;
    const first = idempotencyKeyFor(BOOK, start);
    expect(idempotencyKeyFor(BOOK, start + 119_000)).toBe(first);
    expect(idempotencyKeyFor(BOOK, start + 121_000)).not.toBe(first);
    settleIdempotencyKey(BOOK);
  });
});
