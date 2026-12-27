/** The phone format every identity DTO checks (identity/dto/user-fields.ts): +8801712345678. */
export const PHONE_PATTERN = /^\+8801[3-9]\d{8}$/;

/**
 * A Bangladeshi mobile number the way people write it (01712-345678, 8801712345678,
 * +880 1712 345678) in the API's form. Anything else comes back trimmed, for the API to refuse.
 */
export function normalizePhone(raw: string): string {
  const compact = raw.trim().replace(/[\s().-]/g, '');
  if (/^01[3-9]\d{8}$/.test(compact)) return `+88${compact}`;
  if (/^8801[3-9]\d{8}$/.test(compact)) return `+${compact}`;
  return compact;
}

export const isPhone = (raw: string): boolean => PHONE_PATTERN.test(normalizePhone(raw));
