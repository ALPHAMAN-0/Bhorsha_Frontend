import { api, sendToLogin } from '@/lib/api/client';
import { ApiError, type ErrorEnvelope } from '@/lib/api/errors';
import { sessionFetch } from '@/lib/api/keep-alive';
import type { OpsLiveSnapshot, SocketTicket } from './types';

/** First paint of the ops map (through the gateway, so the token stays in the cookie). */
export const getOpsLive = () => api.get<OpsLiveSnapshot>('/ops/live');

/** A one-time ticket from this app's own BFF route; the browser never sees the JWT. */
export async function fetchSocketTicket(): Promise<SocketTicket> {
  let response: Response;
  try {
    response = await sessionFetch('/api/realtime/ticket', { method: 'POST', cache: 'no-store' });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
  }
  const json = (await response.json().catch(() => null)) as (SocketTicket & Partial<ErrorEnvelope>) | null;
  if (!response.ok || !json || typeof json.ticket !== 'string') {
    if (response.status === 401) sendToLogin();
    throw new ApiError(
      response.status,
      json?.error?.code ?? `HTTP_${response.status}`,
      json?.error?.message ?? `Could not get a live connection ticket (${response.status})`,
      json?.error?.details ?? null,
      json?.meta?.requestId,
    );
  }
  return { ticket: json.ticket, expiresInSeconds: json.expiresInSeconds };
}
