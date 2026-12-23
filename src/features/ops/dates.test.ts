import { describe, expect, it } from 'vitest';
import { dhakaDay, formatDay } from './dates';

describe('dates', () => {
  it('a day ends at midnight in Dhaka, not in UTC', () => {
    expect(dhakaDay(Date.parse('2026-12-23T17:59:59Z'))).toBe('2026-12-23');
    expect(dhakaDay(Date.parse('2026-12-23T18:00:00Z'))).toBe('2026-12-24');
  });

  it('is written like every other date', () => expect(formatDay('2026-12-03')).toBe('3 Dec 2026'));
});
