const APP_URL = (process.env.NEXT_PUBLIC_NASRIN_APP_URL || 'http://localhost:3004').replace(/\/+$/, '');

/** A route in the separate Support and Safety operations app. */
export const nasrinAppUrl = (path: string): string => `${APP_URL}${path.startsWith('/') ? path : `/${path}`}`;
