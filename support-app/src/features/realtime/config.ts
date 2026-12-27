/**
 * The backend's public origin for the Socket.IO connection (no /api/v1). Written
 * out in full so Next.js can copy it into the browser code at build time.
 * Without it, development falls back to the backend's default port.
 */
export const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_ORIGIN || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3002')
).replace(/\/+$/, '');
