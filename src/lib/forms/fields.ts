import * as z from 'zod/mini';
import { normalizePhone, PHONE_PATTERN } from '../phone';
import { PASSWORD_MAX, PASSWORD_MIN } from './limits';

/**
 * The fields that several forms share, with the limits of the API's DTOs. A form is a z.object of
 * these (see features/identity/forms.ts), used with useForm. The API still checks everything again.
 *
 * This is Zod Mini: the same schemas as Zod, with functions in place of methods and less code for the
 * browser. A schema made with the full Zod works in useForm too.
 */

const tooLong = (max: number) => `Use at most ${max.toLocaleString('en')} letters`;

/** A text that has to be there. */
export const needed = (max: number, missing: string) => z.string().check(z.trim(), z.minLength(1, missing), z.maxLength(max, tooLong(max)));

/** A reason or a note that other people read, with the API's smallest and largest length. */
export const reason = (min: number, max: number) =>
  z.string().check(z.trim(), z.minLength(min, min > 1 ? `Write at least ${min} letters` : 'Write a reason'), z.maxLength(max, tooLong(max)));

/** A form with nothing but a reason. */
export const reasonForm = (min: number, max: number) => z.object({ reason: reason(min, max) });

/** An empty field is left out of the call. Anything typed has to pass. */
export const optional = <Out>(field: z.ZodMiniType<Out, string>) =>
  z.pipe(
    z.pipe(
      z.string().check(z.trim()),
      z.transform((typed: string) => typed || undefined),
    ),
    z.optional(field),
  );

export const text = (max: number) => z.string().check(z.maxLength(max, tooLong(max)));

export const phone = z.string().check(z.overwrite(normalizePhone), z.regex(PHONE_PATTERN, 'Type a mobile number like 1712 345 678'));

export const email = z.email('Type an email like name@example.com').check(z.toLowerCase(), z.maxLength(254, 'This email is too long'));

/** The code from the text message. */
export const otp = z.string().check(z.regex(/^\d{6}$/, 'Type all 6 digits of the code'));

export const newPassword = z
  .string()
  .check(z.minLength(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} letters or numbers`), z.maxLength(PASSWORD_MAX, tooLong(PASSWORD_MAX)));

/** An amount or a percentage with at most two decimals. */
export const decimal = (min: number, tooLittle: string, max: number, tooMuch: string) =>
  z.pipe(
    z.pipe(
      z.string().check(z.trim(), z.regex(/^\d+(\.\d{1,2})?$/, 'Type a number like 120 or 120.50')),
      z.transform((typed: string) => Number(typed)),
    ),
    z.number().check(z.gte(min, tooLittle), z.lte(max, tooMuch)),
  );

/** The number of a ride, a user or a case. */
export const recordNumber = z.pipe(
  z.string().check(z.trim(), z.regex(/^#?[1-9]\d{0,8}$/, 'Type a number like 48')),
  z.transform((typed: string) => Number(typed.replace('#', ''))),
);
