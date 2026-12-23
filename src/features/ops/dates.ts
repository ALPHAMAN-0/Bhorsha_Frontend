/** Days as Dhaka counts them. The API sends days as YYYY-MM-DD and moments as ISO strings. */

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' });
const DAY_TEXT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export const DAY_MS = 86_400_000;

/** The Dhaka calendar day of a moment: 2026-12-24. */
export const dhakaDay = (at: number = Date.now()): string => DAY.format(at);

/** 2026-12-03 -> 3 Dec 2026 */
export const formatDay = (day: string): string => DAY_TEXT.format(new Date(`${day}T00:00:00Z`));
