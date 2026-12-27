import 'server-only';

/**
 * Where the NestJS backend runs. Only the Next.js server calls it, through app/api/session,
 * app/api/v1/[...path] and app/api/realtime/ticket, so the browser never sees the token. The one
 * thing the browser opens itself is the live connection (features/realtime/config.ts).
 */
export function backendUrl(): string {
  return (process.env.BACKEND_URL ?? 'http://localhost:3002').replace(/\/+$/, '');
}
