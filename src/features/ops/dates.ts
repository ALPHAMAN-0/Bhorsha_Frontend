/** Days as Dhaka counts them. The API sends days as YYYY-MM-DD and moments as ISO strings. */

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' });
const DAY_TEXT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export const DAY_MS = 86_400_000;

/** The Dhaka calendar day of a moment: 2026-12-24. */
export const dhakaDay = (at: number = Date.now()): string => DAY.format(at);

/** 2026-12-03 -> 3 Dec 2026 */
export const formatDay = (day: string): string => DAY_TEXT.format(new Date(`${day}T00:00:00Z`));

/** The first and the last moment of a Dhaka day. The API reads a day alone as a UTC day, 6 hours off. */
export const dayStart = (day: string): string => `${day}T00:00:00+06:00`;
export const dayEnd = (day: string): string => `${day}T23:59:59.999+06:00`;

/** The value if it is a day that exists: 2026-02-31 is not. */
export function validDay(value: string | null | undefined): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const at = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(at) && new Date(at).toISOString().startsWith(value) ? value : undefined;
}

/** A moment as <input type="datetime-local"> shows it in Dhaka, and back. Bangladesh has no summer time. */
export const toTimeInput = (iso: string): string => new Date(Date.parse(iso) + DAY_MS / 4).toISOString().slice(0, 16);
export const fromTimeInput = (value: string): string => `${value}:00+06:00`;
