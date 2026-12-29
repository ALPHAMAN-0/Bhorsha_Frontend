/** Small helpers for reading filters from a page's URL. Anything invalid falls back to "not set". */

export type ParamSource = { get(name: string): string | null };

/** The `searchParams` of a page on the server, read as the browser reads its address. */
export const fromPage = (params: Record<string, string | string[] | undefined>): ParamSource => ({
  get: (name) => [params[name]].flat()[0] ?? null,
});

/** A whole number of at least 1, or undefined. */
export function positiveInt(value: string | null | undefined): number | undefined {
  if (!value || !/^\d{1,9}$/.test(value.trim())) return undefined;
  const n = Number(value);
  return n >= 1 ? n : undefined;
}

/** The value if it is one of the allowed words, else undefined. */
export function oneOf<T extends string>(value: string | null | undefined, allowed: readonly T[]): T | undefined {
  return allowed.find((item) => item === value);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Builds "?a=1&b=2" from the entries that are set; "" when none are. */
export function toSearch(entries: Record<string, string | number | boolean | undefined | null>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}
