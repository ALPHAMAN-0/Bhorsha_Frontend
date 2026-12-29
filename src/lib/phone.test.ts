import { describe, expect, it } from 'vitest';
import { formatPhone, isPhone, localPhone, normalizePhone } from './phone';

describe('normalizePhone', () => {
  it.each(['01712345678', '01712-345678', '8801712345678', '+8801712345678', ' +880 1712 345678 ', '(+880) 1712-345678', '1712 345 678', '+88001712345678'])(
    '%s is +8801712345678',
    (raw) => expect(normalizePhone(raw)).toBe('+8801712345678'),
  );

  it('leaves what is not a Bangladeshi mobile number for the API to refuse', () => {
    expect(normalizePhone('0212345')).toBe('0212345');
    for (const raw of ['', '01212345678', '0171234567', '+14155550100', '017123456789']) expect(isPhone(raw)).toBe(false);
  });
});

describe('showing a number', () => {
  it('writes it in groups, with or without +880', () => {
    expect(localPhone('+8801712345678')).toBe('1712 345 678');
    expect(formatPhone('01712345678')).toBe('+880 1712 345 678');
  });

  it('leaves half a number and the hidden digits of the API as they are', () => {
    expect(localPhone('0171')).toBe('0171');
    expect(formatPhone('+88017****678')).toBe('+88017****678');
  });
});
