import { describe, expect, it } from 'vitest';
import { isPhone, normalizePhone } from './phone';

describe('normalizePhone', () => {
  it.each(['01712345678', '01712-345678', '8801712345678', '+8801712345678', ' +880 1712 345678 ', '(+880) 1712-345678'])(
    '%s is +8801712345678',
    (raw) => expect(normalizePhone(raw)).toBe('+8801712345678'),
  );

  it('leaves what is not a Bangladeshi mobile number for the API to refuse', () => {
    expect(normalizePhone('0212345')).toBe('0212345');
    for (const raw of ['', '01212345678', '0171234567', '+14155550100', '017123456789']) expect(isPhone(raw)).toBe(false);
  });
});
