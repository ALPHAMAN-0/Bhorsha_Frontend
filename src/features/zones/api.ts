import { api } from '@/lib/api/client';
import type { NewZoneRule, ZoneRule, ZoneRuleChange } from './types';

export const createZone = (zone: NewZoneRule) => api.post<ZoneRule>('/zone-rules', zone);
export const changeZone = (id: number, change: ZoneRuleChange) => api.patch<ZoneRule>(`/zone-rules/${id}`, change);
export const removeZone = (id: number) => api.delete<ZoneRule>(`/zone-rules/${id}`);

/** Admin only. */
export const removeFloodReport = (id: number, reason: string) => api.delete(`/flood-reports/${id}`, { reason });
