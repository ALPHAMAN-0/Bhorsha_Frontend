import { describe, expect, it } from 'vitest';
import { ApiError } from './api';
import { refusedFields } from './refusals';

const FIELDS = ['otp', 'email', 'licenceNo'];

describe('refusedFields', () => {
  it('puts a 400 beside the fields it names', () => {
    const error = new ApiError(400, 'VALIDATION_FAILED', 'Validation failed', [
      { field: 'email', messages: ['email must be an email'] },
      { field: 'licenceNo', messages: ['licenceNo is required for drivers'] },
    ]);
    expect(refusedFields(error, FIELDS)).toEqual({
      email: 'Email must be an email',
      licenceNo: 'Licence number is required for drivers',
    });
  });

  it('puts a wrong code and a taken value beside their field', () => {
    const wrongCode = new ApiError(
      400,
      'OTP_INVALID',
      'Wrong code: 4 tries left',
    );
    expect(refusedFields(wrongCode, FIELDS)).toEqual({
      otp: 'Wrong code: 4 tries left',
    });
    const taken = new ApiError(409, 'CONFLICT', 'Email already registered');
    expect(refusedFields(taken, FIELDS)).toEqual({
      email: 'Email already registered',
    });
  });

  it('leaves the rest for under the form', () => {
    const refusals = [
      new ApiError(409, 'CONFLICT', 'Phone number already registered'), // not a field here
      new ApiError(409, 'CONFLICT', 'Strike is not active'),
      new ApiError(400, 'VALIDATION_FAILED', 'Validation failed', [
        { field: 'email', messages: ['email must be an email'] },
        { field: 'role', messages: ['role must be RIDER or DRIVER'] },
      ]),
      new Error('Something else'),
    ];
    for (const refusal of refusals) {
      expect(refusedFields(refusal, FIELDS)).toEqual({});
    }
  });
});
