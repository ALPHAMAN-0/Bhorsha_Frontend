import { describe, expect, it } from 'vitest';
import { firstName, formatDate, formatLeft, formatLongDay, formatShortDay, formatTk, formatWait, humanize } from './format';

const NOW = Date.parse('2026-12-24T12:00:00Z');
const at = (minutes: number) => new Date(NOW + minutes * 60_000).toISOString();

describe('times in words', () => {
  it('says how long something waits', () => {
    expect(formatWait(at(-40), NOW)).toBe('40 min');
    expect(formatWait(at(-47 * 60 - 59), NOW)).toBe('47 h');
    expect(formatWait(at(-3 * 24 * 60), NOW)).toBe('3 days');
    // The clock of the computer can be behind the clock of the API.
    expect(formatWait(at(2), NOW)).toBe('Just now');
  });

  it('says how much time is left', () => {
    expect(formatLeft(at(130), NOW)).toBe('2 h 10 min');
    expect(formatLeft(at(39.5), NOW)).toBe('40 min');
    expect(formatLeft(at(-5), NOW)).toBe('0 min');
  });

  it('writes the day of Dhaka, not the day of London', () => {
    expect(formatDate('2026-10-01T18:30:00Z')).toBe('2 Oct 2026');
    expect(formatShortDay('2026-10-01T18:30:00Z')).toBe('2 Oct');
    expect(formatDate(null)).toBe('—');
    expect(formatLongDay(Date.parse('2026-12-23T18:30:00Z'))).toBe('Thursday 24 December 2026');
  });
});

describe('money and names', () => {
  it('writes Tk in front and no empty decimals', () => {
    expect(formatTk(1250)).toBe('Tk 1,250');
    expect(formatTk(177.75)).toBe('Tk 177.75');
    expect(formatTk(undefined)).toBe('—');
  });

  it('calls people by their name, not by "Md."', () => {
    expect(firstName('Farhana Islam')).toBe('Farhana');
    expect(firstName(' Md. Karim  Uddin')).toBe('Karim');
    expect(firstName('Dr')).toBe('Dr');
  });

  it('turns a word of the API into a readable one', () => {
    expect(humanize('UNDER_REVIEW')).toBe('Under review');
    expect(humanize(null)).toBe('—');
  });
});
