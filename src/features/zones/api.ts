import { api, sendToLogin } from '@/lib/api/client';
import { ApiError, type ErrorEnvelope } from '@/lib/api/errors';
import { sessionFetch } from '@/lib/api/keep-alive';
import type { NewZoneRule, StaffFloodReport, ZoneRule, ZoneRuleChange } from './types';
import { type ZoneFilters, zonesQuery } from './zones';

export const listZones = (filters: ZoneFilters) => api.page<ZoneRule>('/zone-rules', zonesQuery(filters));
export const createZone = (zone: NewZoneRule) => api.post<ZoneRule>('/zone-rules', zone);
export const changeZone = (id: number, change: ZoneRuleChange) => api.patch<ZoneRule>(`/zone-rules/${id}`, change);
export const removeZone = (id: number) => api.delete<ZoneRule>(`/zone-rules/${id}`);

export const listFloodReports = (filters: ZoneFilters) => api.page<StaffFloodReport>('/flood-reports', zonesQuery(filters));

/** Admin only. This DELETE needs a body (the reason), which api.delete cannot send. */
export async function removeFloodReport(id: number, reason: string): Promise<void> {
  const response = await sessionFetch(`/api/v1/flood-reports/${id}`, {
    method: 'DELETE',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  if (response.ok) return;
  if (response.status === 401) sendToLogin();
  const json = (await response.json().catch(() => null)) as ErrorEnvelope | null;
  throw new ApiError(
    response.status,
    json?.error.code ?? `HTTP_${response.status}`,
    json?.error.message ?? `The request failed (${response.status})`,
    json?.error.details ?? null,
    json?.meta.requestId,
  );
}
