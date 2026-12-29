import { z } from 'zod';
import { BREAKDOWN_REASONS } from './breakdown';
import { toBdPhone } from './phone';
import { PIN_LENGTH } from './rides';
import type { Point } from './types';

/**
 * What each form takes, with the same limits as the API's DTOs, so a mistake shows beside its
 * field before anything is sent. The API still checks everything again.
 * Only forms import this file: Zod is big, and every page reads rides.ts and places.ts.
 */

/** Most letters the API takes in a field; the inputs stop there too. */
export const MAX = {
  password: 72,
  fullName: 100,
  licenceNo: 30,
  contactName: 100,
  relation: 40,
  floodNote: 120,
  breakdownDetail: 160,
  message: 500,
  comment: 500,
  appeal: 4000,
} as const;

/* ------------------------------------------------------------ the fields */

const needed = (max: number, missing: string) =>
  z.string().trim().min(1, missing).max(max, `Use at most ${max} letters`);

/** An empty field is left out of the call; anything typed has to pass. */
const optional = <Out>(field: z.ZodType<Out, string>) =>
  z
    .string()
    .trim()
    .transform((typed) => typed || undefined)
    .pipe(field.optional());

/** Notes other people read: the API refuses < and >. */
const plainText = (max: number) =>
  z
    .string()
    .max(max, `Use at most ${max} letters`)
    .regex(/^[^<>]*$/, 'Leave out < and >');

const phone = z
  .string()
  .transform(toBdPhone)
  .pipe(
    z
      .string()
      .regex(/^\+8801[3-9]\d{8}$/, 'Type a mobile number like 01712345678'),
  );

const otp = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Type the 6 digits from the text');

const newPassword = z
  .string()
  .min(8, 'Use at least 8 letters or numbers')
  .max(MAX.password, `Use at most ${MAX.password} letters`);

const taka = (least: number, tooLittle: string) =>
  z
    .string()
    .trim()
    .regex(/^(\d+|\d*\.\d{1,2})$/, 'Type an amount like 120 or 120.50')
    .transform(Number)
    .pipe(z.number().min(least, tooLittle).max(100_000, 'At most Tk 100,000'));

const degrees = (most: number) =>
  z
    .string()
    .trim()
    .regex(/^-?\d+(\.\d+)?$/, 'Type a number like 23.7806')
    .transform(Number)
    .pipe(
      z.number().min(-most, `At least -${most}`).max(most, `At most ${most}`),
    );

/* ------------------------------------------------------------- the forms */

export const loginForm = z.object({
  phone,
  password: z
    .string()
    .min(1, 'Type your password')
    .max(MAX.password, `Use at most ${MAX.password} letters`),
});

export const phoneForm = z.object({ phone });

export const signUpForm = z.object({
  otp,
  fullName: needed(MAX.fullName, 'Type your name'),
  licenceNo: needed(MAX.licenceNo, 'Type your licence number').toUpperCase(),
  email: optional(
    z
      .email('Type an email like name@example.com')
      .toLowerCase()
      .max(254, 'This email is too long'),
  ),
  password: newPassword,
});

export const resetForm = z.object({ otp, newPassword });

export const contactForm = z.object({
  name: needed(MAX.contactName, 'Type their name').min(
    2,
    'Use at least 2 letters',
  ),
  phone,
  relation: optional(
    z.string().max(MAX.relation, `Use at most ${MAX.relation} letters`),
  ),
});

export const PLATE_EXAMPLE = 'DHAKA METRO-GA 11-2345';

export const plateForm = z.object({
  regNo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z]+(?: [A-Z]+)*-[A-Z]{1,3} \d{2}-\d{4}$/,
      `Type it like ${PLATE_EXAMPLE}`,
    ),
});

export const floodForm = z.object({ note: optional(plainText(MAX.floodNote)) });

export const breakdownForm = z.object({
  reason: z.enum(BREAKDOWN_REASONS, 'Choose what happened'),
  detail: plainText(MAX.breakdownDetail),
});

export const messageForm = z.object({
  text: needed(MAX.message, 'Write a message first'),
});

export const pinForm = z.object({
  pin: z
    .string()
    .regex(
      new RegExp(`^\\d{${PIN_LENGTH}}$`),
      `Type all ${PIN_LENGTH} digits of the PIN`,
    ),
});

export const ratingForm = z.object({
  score: z
    .string()
    .regex(/^[1-5]$/, 'Choose 1 to 5 stars')
    .transform(Number),
  comment: optional(
    z.string().max(MAX.comment, `Use at most ${MAX.comment} letters`),
  ),
});

export const appealForm = z.object({
  statement: needed(MAX.appeal, 'Tell us what happened'),
});

/** Paying dues: the API takes Tk 1 or more. */
export const duesForm = z.object({ amountTk: taka(1, 'Pay at least Tk 1') });

/** Change still owed to a rider: the API takes one paisa or more. */
export const changeForm = z.object({
  changeTk: taka(0.01, 'Type more than Tk 0'),
});

export const pointForm = z.object({ lat: degrees(90), lng: degrees(180) });

/** A typed location, or null when it is not one. */
export function typedPoint(lat: string, lng: string): Point | null {
  return pointForm.safeParse({ lat, lng }).data ?? null;
}

const MAX_PAPER_MB = 2;
export const PAPER_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

/**
 * A paper after a big photo is shrunk. Some phones do not say what a file is: the API looks inside
 * it, so that one is let through.
 */
export const paperFile = z
  .file()
  .refine(
    ({ type }) => type === '' || PAPER_TYPES.includes(type),
    'Send a JPG or PNG photo, or a PDF',
  )
  .min(1, 'This file is empty')
  .max(
    MAX_PAPER_MB * 1024 * 1024,
    `This file is over ${MAX_PAPER_MB} MB. Send a smaller one`,
  );

/* ------------------------------------------- what the API client is given */

export type SignUp = z.output<typeof signUpForm> & { phone: string };
export type NewContact = z.output<typeof contactForm>;
