import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/errors';
import { refusedFields } from './refused-fields';

describe('refusedFields', () => {
  it('puts each message of a 400 beside its field, without the name the API has for it', () => {
    const error = new ApiError(400, 'VALIDATION_FAILED', 'Validation failed', [
      { field: 'fullName', messages: ['fullName must be shorter than or equal to 100 characters', 'second'] },
      { field: 'phone', messages: ['Phone must look like +8801712345678'] },
    ]);
    expect(refusedFields(error, ['fullName', 'phone', 'email'])).toEqual({
      fullName: 'Must be shorter than or equal to 100 characters',
      phone: 'Phone must look like +8801712345678',
    });
  });

  it('puts a 409 beside the value that is taken, and a wrong code beside the code', () => {
    const taken = new ApiError(409, 'CONFLICT', 'Email is already registered');
    expect(refusedFields(taken, ['phone', 'email'])).toEqual({ email: 'Email is already registered' });
    const code = new ApiError(400, 'OTP_INVALID', 'Wrong code: 4 tries left');
    expect(refusedFields(code, ['otp'])).toEqual({ otp: 'Wrong code: 4 tries left' });
  });

  it('is empty for a refusal about something that the form does not have', () => {
    const taken = new ApiError(409, 'CONFLICT', 'Phone number is already registered');
    expect(refusedFields(taken, ['otp'])).toEqual({});
    expect(refusedFields(new ApiError(409, 'CONFLICT', 'Driver is already VERIFIED'), ['reason'])).toEqual({});
    expect(refusedFields(new Error('Cannot reach the server'), ['phone'])).toEqual({});
  });
});
