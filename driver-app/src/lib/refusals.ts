import { ApiError } from './api';
import { fieldLines, plainWords } from './messages';

/** What the API answers 409 to when the same value is on another account. */
const TAKEN: [RegExp, string][] = [
  [/^Phone number /, 'phone'],
  [/^Email /, 'email'],
  [/^Licence number /, 'licenceNo'],
  [/^Registration number /, 'regNo'],
];

/**
 * The API's refusal, put beside the fields it is about: a 400 that names fields, a wrong code, or
 * a 409 for a value that is taken. {} when some of it is about no field of this form; then the
 * whole message belongs under the form.
 */
export function refusedFields(
  error: unknown,
  fields: readonly string[],
): Record<string, string> {
  if (!(error instanceof ApiError)) {
    return {};
  }
  const lines = linesOf(error);
  return lines.every(({ field }) => fields.includes(field))
    ? Object.fromEntries(lines.map(({ field, line }) => [field, line]))
    : {};
}

function linesOf(error: ApiError): { field: string; line: string }[] {
  const line = plainWords(error.message);
  if (error.code === 'VALIDATION_FAILED') {
    return fieldLines(error.details);
  }
  if (error.code === 'OTP_INVALID') {
    return [{ field: 'otp', line }];
  }
  const taken =
    error.status === 409 && TAKEN.find(([words]) => words.test(error.message));
  return taken ? [{ field: taken[1], line }] : [];
}
