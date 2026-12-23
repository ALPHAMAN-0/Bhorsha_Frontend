import { describe, expect, it } from 'vitest';
import { dayEnd, dayStart, dhakaDay, formatDay, validDay } from './dates';

describe('dates', () => {
  it('a day ends at midnight in Dhaka, not in UTC', () => {
    expect(dhakaDay(Date.parse('2026-12-23T17:59:59Z'))).toBe('2026-12-23');
    expect(dhakaDay(Date.parse('2026-12-23T18:00:00Z'))).toBe('2026-12-24');
  });

  it('starts and ends as Dhaka counts it', () => {
    expect(new Date(dayStart('2026-12-24')).toISOString()).toBe('2026-12-23T18:00:00.000Z');
    expect(new Date(dayEnd('2026-12-24')).toISOString()).toBe('2026-12-24T17:59:59.999Z');
  });

  it('takes only days that exist', () => {
    expect(validDay('2026-12-24')).toBe('2026-12-24');
    for (const wrong of ['2026-02-31', '2026-13-01', '24-12-2026', '2026-12-24T00:00:00Z', '', null]) expect(validDay(wrong)).toBeUndefined();
  });

  it('is written like every other date', () => expect(formatDay('2026-12-03')).toBe('3 Dec 2026'));
});
