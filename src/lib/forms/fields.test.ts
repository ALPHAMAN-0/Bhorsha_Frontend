import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { decimal, email, needed, newPassword, optional, otp, phone, reason, recordNumber, text } from './fields';

const problem = (schema: z.ZodMiniType, value: unknown) => schema.safeParse(value).error?.issues[0].message;

describe('the fields the forms share', () => {
  it('takes the spaces off and asks for a text that is missing', () => {
    const name = needed(100, 'Type the full name');
    expect(name.parse('  Nadia Ahmed ')).toBe('Nadia Ahmed');
    expect(problem(name, '   ')).toBe('Type the full name');
    expect(problem(name, 'a'.repeat(101))).toBe('Use at most 100 letters');
  });

  it('sends a phone number in the form of the API, however it was typed', () => {
    for (const typed of ['1712 345 678', '01712-345678', '+8801712345678']) expect(phone.parse(typed)).toBe('+8801712345678');
    expect(problem(phone, '0212345')).toBe('Type a mobile number like 1712 345 678');
  });

  it('leaves an empty optional field out of the call', () => {
    const form = z.object({ email: optional(email), relation: optional(text(40)) });
    expect(form.parse({ email: '  ', relation: '' })).toEqual({ email: undefined, relation: undefined });
    expect(form.parse({ email: 'Nadia@Example.com', relation: ' Sister ' })).toEqual({ email: 'nadia@example.com', relation: 'Sister' });
    expect(problem(form, { email: 'nadia@', relation: '' })).toBe('Type an email like name@example.com');
  });

  it('has the limits of the API for codes and passwords', () => {
    expect(problem(otp, '12345')).toBe('Type all 6 digits of the code');
    expect(problem(newPassword, '1234567')).toBe('Use at least 8 letters or numbers');
    expect(problem(newPassword, 'a'.repeat(73))).toBe('Use at most 72 letters');
    // A space can be part of a password.
    expect(newPassword.parse(' secret 12 ')).toBe(' secret 12 ');
  });

  it('reads an amount with at most two decimals', () => {
    const amount = decimal(0.01, 'More than Tk 0', 34, 'The legal limit is Tk 34');
    expect(amount.parse(' 32.5 ')).toBe(32.5);
    expect(problem(amount, '0')).toBe('More than Tk 0');
    expect(problem(amount, '36')).toBe('The legal limit is Tk 34');
    for (const typed of ['', 'ten', '1.005', '-5', '1e3']) expect(problem(amount, typed)).toBe('Type a number like 120 or 120.50');
  });

  it('asks for a reason that is long enough', () => {
    expect(problem(reason(3, 300), ' a ')).toBe('Write at least 3 letters');
    expect(problem(reason(1, 1000), '')).toBe('Write a reason');
  });

  it('reads the number of a ride or a case', () => {
    expect(recordNumber.parse(' #48 ')).toBe(48);
    expect(problem(recordNumber, '0')).toBe('Type a number like 48');
  });
});
