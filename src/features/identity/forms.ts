import * as z from 'zod/mini';
import { email, needed, newPassword, optional, otp, PASSWORD_MAX, phone, text } from '@/lib/forms/fields';
import { ROLES } from '@/lib/auth/roles';

/** The forms of the identity module, with the rules of its DTOs (bhorsha/src/modules/identity/dto). */

/** The largest lengths. The inputs stop there too. */
export const MAX = { fullName: 100, email: 254, licenceNo: 30, contactName: 100, relation: 40 } as const;

const fullName = needed(MAX.fullName, 'Type the full name');

/** Any password goes to the API: a rule here would tell a stranger what the passwords look like. */
export const loginForm = z.object({
  phone,
  password: z.string().check(z.minLength(1, 'Type your password'), z.maxLength(PASSWORD_MAX, 'This password is too long')),
});

const licenceNo = needed(MAX.licenceNo, 'Type your licence number').check(z.toUpperCase());
/** The API refuses a rider who sends one. */
const noLicenceNo = z.pipe(
  z.string(),
  z.transform(() => undefined),
);

export const signUpForm = {
  RIDER: z.object({ fullName, phone, password: newPassword, licenceNo: noLicenceNo }),
  DRIVER: z.object({ fullName, phone, password: newPassword, licenceNo }),
};

export const codeForm = z.object({ otp });

export const phoneForm = z.object({ phone });

export const newPasswordForm = z.object({ otp, newPassword });

/** The name and the email of an account. An empty email takes the old one away. */
export const profileForm = z.object({ fullName, email: optional(email) });

export const contactForm = z.object({
  name: needed(MAX.contactName, 'Type their name').check(z.minLength(2, 'Use at least 2 letters')),
  phone,
  relation: optional(text(MAX.relation)),
});

export const staffForm = z.object({
  fullName,
  phone,
  email: optional(email),
  role: z.enum(['SUPPORT', 'ADMIN'], 'Choose a role'),
  password: newPassword,
});

/** What an Admin changes on an account. */
export const accountForm = z.extend(profileForm, { role: z.enum(ROLES) });
