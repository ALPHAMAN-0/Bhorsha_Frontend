/** Display helpers. The API sends money in Tk (two decimals) and times as ISO strings. */

const TIME_ZONE = 'Asia/Dhaka';

const tk = new Intl.NumberFormat('en-BD', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function formatTk(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : `Tk ${tk.format(value)}`;
}

export function formatKm(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} km`;
}

const dateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: TIME_ZONE,
});

export function formatDateTime(iso: string | null | undefined): string {
  return iso ? dateTime.format(new Date(iso)) : '—';
}

const day = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: TIME_ZONE });
const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: TIME_ZONE });

/** "2 Oct 2026" */
export function formatDate(iso: string | null | undefined): string {
  return iso ? day.format(new Date(iso)) : '—';
}

/** "2 Oct" */
export function formatShortDay(iso: string | null | undefined): string {
  return iso ? shortDay.format(new Date(iso)) : '—';
}

const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TIME_ZONE });

/** "Thursday 24 December 2026". Some browsers put a comma in it and others do not, so only the words are used. */
export const formatLongDay = (at: number): string =>
  longDay
    .formatToParts(at)
    .filter(({ type }) => type !== 'literal')
    .map(({ value }) => value)
    .join(' ');

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "in 5 minutes", "2 hours ago". */
export function formatRelative(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return '—';
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return relative.format(seconds, 'second');
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour');
  return relative.format(Math.round(seconds / 86400), 'day');
}

/** How long something waits: "Just now", "40 min", "5 h", "3 days". */
export function formatWait(since: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(since)) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} h`;
  return `${Math.floor(minutes / (24 * 60))} days`;
}

/** The time until a moment: "2 h 10 min", "40 min". */
export function formatLeft(until: string, now: number): string {
  const minutes = Math.max(0, Math.ceil((Date.parse(until) - now) / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

/** UNDER_REVIEW -> "Under review". */
export function humanize(value: string | null | undefined): string {
  if (!value) return '—';
  const words = value.toLowerCase().split('_');
  return [words[0].charAt(0).toUpperCase() + words[0].slice(1), ...words.slice(1)].join(' ');
}

const TITLES = /^(md|mst|mr|mrs|ms|dr)\.?$/i;

/** What to call someone: "Md. Karim Uddin" is Karim. */
export function firstName(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  return words.find((word) => !TITLES.test(word)) ?? words[0];
}

export function formatPoint(point: { lat: number; lng: number } | null | undefined): string {
  return point ? `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}` : '—';
}
