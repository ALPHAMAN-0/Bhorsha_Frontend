/** The phone format every identity DTO checks (identity/dto/user-fields.ts): +8801712345678. */
export const PHONE_PATTERN = /^\+8801[3-9]\d{8}$/;

/**
 * A Bangladeshi mobile number the way people write it (01712-345678, 1712 345 678, 8801712345678,
 * +880 1712 345678) in the API's form. Anything else comes back trimmed, for the API to refuse.
 */
export function normalizePhone(raw: string): string {
  const compact = raw.trim().replace(/[\s().-]/g, '');
  if (/^1[3-9]\d{8}$/.test(compact)) return `+880${compact}`;
  if (/^01[3-9]\d{8}$/.test(compact)) return `+88${compact}`;
  if (/^8801[3-9]\d{8}$/.test(compact)) return `+${compact}`;
  // The +880 in front of the field is easily typed once more: "+88001712345678".
  if (/^\+?88001[3-9]\d{8}$/.test(compact)) return `+880${compact.replace(/^\+?8800/, '')}`;
  return compact;
}

export const isPhone = (raw: string): boolean => PHONE_PATTERN.test(normalizePhone(raw));

/** What a field with +880 in front shows: "1712 345 678". A number that is not complete stays as it was typed. */
export function localPhone(raw: string): string {
  const [, operator, middle, end] = /^\+880(\d{4})(\d{3})(\d{3})$/.exec(normalizePhone(raw)) ?? [];
  return operator ? `${operator} ${middle} ${end}` : raw;
}

/** "+880 1712 345 678", to read. Anything else stays as it is: the API hides digits of some numbers. */
export const formatPhone = (raw: string): string => (isPhone(raw) ? `+880 ${localPhone(raw)}` : raw);
