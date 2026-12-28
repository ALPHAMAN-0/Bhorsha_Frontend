import { describe, expect, it } from 'vitest';
import { breakdownNote, namesWords } from './breakdown';

describe('the note of a breakdown', () => {
  it('starts with the reason, then what the driver typed', () => {
    expect(breakdownNote('Flat tyre', '')).toBe('Flat tyre');
    expect(breakdownNote('Flat tyre', '  near the pump ')).toBe(
      'Flat tyre: near the pump',
    );
  });

  it('is one the API takes: no < or >, and at most 200 characters', () => {
    expect(breakdownNote('Accident', '<b>gate 2</b>')).toBe(
      'Accident: bgate 2/b',
    );
    expect(breakdownNote('Accident', 'x'.repeat(300))).toHaveLength(200);
  });
});

describe('names', () => {
  it('are joined as in a sentence', () => {
    expect(namesWords(['Nusrat'])).toBe('Nusrat');
    expect(namesWords(['Nusrat', 'Tanvir'])).toBe('Nusrat and Tanvir');
    expect(namesWords(['A', 'B', 'C'])).toBe('A, B and C');
  });
});
