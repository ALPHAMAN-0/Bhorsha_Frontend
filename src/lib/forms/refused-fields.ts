import { ApiError } from '../api/errors';

/** What a 409 starts with when the same value is on another account (common/filters of the API). */
const TAKEN: ReadonlyArray<[RegExp, string]> = [
  [/^Phone number /, 'phone'],
  [/^Email /, 'email'],
  [/^Licence number /, 'licenceNo'],
];

/** "email must be shorter than ..." starts with the API's name for the field: the label says it already. */
function sentence(field: string, message: string): string {
  const rest = message.startsWith(`${field} `) ? message.slice(field.length + 1) : message;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function linesOf(error: ApiError): Array<[field: string, line: string]> {
  if (error.code === 'VALIDATION_FAILED') return Object.entries(error.fieldErrors).map(([field, line]) => [field, sentence(field, line)]);
  if (error.code === 'OTP_INVALID') return [['otp', error.message]];
  const taken = error.status === 409 ? TAKEN.find(([words]) => words.test(error.message)) : undefined;
  return taken ? [[taken[1], error.message]] : [];
}

/**
 * A refusal in the shape of a 400 about these fields. For a 409 that the page knows the field of,
 * such as a price above the legal limit: then the form shows it beside that field.
 */
export const about = (refusal: ApiError, problems: Record<string, string>): ApiError =>
  new ApiError(
    400,
    'VALIDATION_FAILED',
    refusal.message,
    Object.entries(problems).map(([field, message]) => ({ field, messages: [message] })),
    refusal.requestId,
  );

/**
 * The API's refusal, put beside the fields it is about: a 400 that names fields, a wrong code, or a
 * 409 for a value that is taken. Empty when a part of it is about no field of this form: then the
 * whole message belongs above the form.
 */
export function refusedFields(error: unknown, fields: readonly string[]): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  const lines = linesOf(error);
  return lines.every(([field]) => fields.includes(field)) ? Object.fromEntries(lines) : {};
}
