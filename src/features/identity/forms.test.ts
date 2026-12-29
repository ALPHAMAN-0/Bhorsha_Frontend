import { describe, expect, it } from 'vitest';
import { parse, safeParse } from 'zod/mini';
import { signUpForm, staffForm } from './forms';

const staff = { fullName: 'Farhana Akter', phone: '1712 345 678', email: '', role: 'SUPPORT', password: 'Bhorsha123' };

describe('a new account for staff', () => {
  it('is sent the way the API wants it: the whole phone number, and no empty email', () => {
    expect(parse(staffForm, staff)).toEqual({ ...staff, phone: '+8801712345678', email: undefined });
  });

  it('names every field that is wrong', () => {
    const { error } = safeParse(staffForm, { fullName: ' ', phone: '0171', email: 'farhana', role: 'RIDER', password: 'short' });
    expect(error?.issues.map(({ path }) => path[0])).toEqual(['fullName', 'phone', 'email', 'role', 'password']);
  });
});

describe('the sign-up', () => {
  const typed = { fullName: 'Karim', phone: '01712345678', password: 'Bhorsha123', licenceNo: ' dk-0012345 ' };

  it('asks a driver for the licence number, and never sends one for a rider', () => {
    expect(parse(signUpForm.DRIVER, typed).licenceNo).toBe('DK-0012345');
    expect(safeParse(signUpForm.DRIVER, { ...typed, licenceNo: '' }).success).toBe(false);
    expect(parse(signUpForm.RIDER, typed).licenceNo).toBeUndefined();
  });
});
