import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import * as forms from './schemas';

/** The first message of each field that did not pass; {} when the form is fine. */
function problems(form: z.ZodType, values: unknown): Record<string, string> {
  const result = form.safeParse(values);
  const all = result.success ? [] : [...result.error.issues].reverse();
  return Object.fromEntries(all.map((i) => [String(i.path[0]), i.message]));
}

const SIGN_UP = {
  otp: ' 123456 ',
  fullName: ' Sohel Rana ',
  licenceNo: 'dk-0123456789',
  email: '',
  password: 'Str0ngPass!',
};

describe('the account forms', () => {
  it('sends the phone the way the API wants it, however it is typed', () => {
    for (const phone of ['01712345678', '1712-345678', '+880 1712 345678']) {
      expect(forms.phoneForm.parse({ phone })).toEqual({
        phone: '+8801712345678',
      });
    }
    for (const phone of ['', '0171234567', '01212345678', '+14155550100']) {
      expect(problems(forms.phoneForm, { phone }).phone).toMatch(/01712345678/);
    }
  });

  it('names every empty field of the login', () => {
    expect(problems(forms.loginForm, { phone: '', password: '' })).toEqual({
      phone: 'Type a mobile number like 01712345678',
      password: 'Type your password',
    });
  });

  it('cleans what a new driver typed and leaves an empty email out', () => {
    expect(forms.signUpForm.parse(SIGN_UP)).toEqual({
      otp: '123456',
      fullName: 'Sohel Rana',
      licenceNo: 'DK-0123456789',
      email: undefined,
      password: 'Str0ngPass!',
    });
  });

  it('refuses a wrong code, email and password', () => {
    const wrong = {
      ...SIGN_UP,
      otp: '12345',
      email: 'a@b',
      password: '1234567',
    };
    expect(Object.keys(problems(forms.signUpForm, wrong)).sort()).toEqual([
      'email',
      'otp',
      'password',
    ]);
    expect(
      problems(forms.resetForm, { otp: '123456', newPassword: 'x'.repeat(73) }),
    ).toHaveProperty('newPassword');
  });

  it('needs two letters in the name of an emergency contact', () => {
    const contact = { name: 'R', phone: '01712345678', relation: ' ' };
    expect(problems(forms.contactForm, contact)).toEqual({
      name: 'Use at least 2 letters',
    });
    expect(
      forms.contactForm.parse({ ...contact, name: 'Rahim' }).relation,
    ).toBeUndefined();
  });
});

describe('the vehicle and paper forms', () => {
  it('takes a plate in small letters, but not in another shape', () => {
    expect(
      forms.plateForm.parse({ regNo: ' dhaka metro-ga 11-2345 ' }),
    ).toEqual({ regNo: 'DHAKA METRO-GA 11-2345' });
    for (const regNo of ['', 'DHAKA 11-2345', 'DHAKA METRO-GA 112345']) {
      expect(problems(forms.plateForm, { regNo })).toHaveProperty('regNo');
    }
  });

  it('takes a photo or a PDF of up to 2 MB', () => {
    const file = (bytes: number, type: string) =>
      new File([new Uint8Array(bytes)], 'licence', { type });
    const takes = (one: File) => forms.paperFile.safeParse(one).success;
    expect(takes(file(2 * 1024 * 1024, 'application/pdf'))).toBe(true);
    expect(takes(file(2 * 1024 * 1024 + 1, 'application/pdf'))).toBe(false);
    expect(takes(file(10, 'image/gif'))).toBe(false);
    expect(takes(file(0, 'image/png'))).toBe(false);
    expect(takes(file(10, ''))).toBe(true); // the API looks inside it
  });
});

describe('the forms on the road', () => {
  it('wants a reason for a breakdown and no < or > in notes', () => {
    expect(
      problems(forms.breakdownForm, { reason: '', detail: '<b>' }),
    ).toEqual({ reason: 'Choose what happened', detail: 'Leave out < and >' });
    expect(forms.floodForm.parse({ note: '  ' }).note).toBeUndefined();
    expect(problems(forms.floodForm, { note: 'x'.repeat(121) })).toHaveProperty(
      'note',
    );
  });

  it('wants four digits, a real message and one to five stars', () => {
    expect(problems(forms.pinForm, { pin: '123' })).toHaveProperty('pin');
    expect(problems(forms.messageForm, { text: '  ' })).toHaveProperty('text');
    expect(problems(forms.ratingForm, { score: '', comment: '' })).toEqual({
      score: 'Choose 1 to 5 stars',
    });
    expect(forms.ratingForm.parse({ score: '4', comment: '' }).score).toBe(4);
    expect(problems(forms.appealForm, { statement: ' ' })).toHaveProperty(
      'statement',
    );
  });

  it('takes only a point on the map', () => {
    expect(forms.pointForm.parse({ lat: '23.78', lng: ' 90.41 ' })).toEqual({
      lat: 23.78,
      lng: 90.41,
    });
    expect(problems(forms.pointForm, { lat: '91', lng: 'abc' })).toEqual({
      lat: 'At most 90',
      lng: 'Type a number like 23.7806',
    });
  });
});

describe('the money forms', () => {
  it('takes at least Tk 1 of dues, but any change', () => {
    expect(forms.duesForm.parse({ amountTk: '12.06' }).amountTk).toBe(12.06);
    expect(problems(forms.duesForm, { amountTk: '0.99' }).amountTk).toBe(
      'Pay at least Tk 1',
    );
    expect(forms.changeForm.parse({ changeTk: '.5' }).changeTk).toBe(0.5);
    expect(problems(forms.changeForm, { changeTk: '0' })).toHaveProperty(
      'changeTk',
    );
  });

  it('refuses anything that is not an amount in Tk', () => {
    for (const amountTk of ['', 'ten', '1.234', '-5', '100001']) {
      expect(problems(forms.duesForm, { amountTk })).toHaveProperty('amountTk');
    }
  });
});
