import { api } from '@/lib/api/client';
import type { NewZoneRule, StaffFloodReport, ZoneRule, ZoneRuleChange } from './types';
import { type FloodFilters, floodsQuery, type ZoneFilters, zonesQuery } from './zones';

export const listZones = (filters: ZoneFilters) => api.page<ZoneRule>('/zone-rules', zonesQuery(filters));
export const createZone = (zone: NewZoneRule) => api.post<ZoneRule>('/zone-rules', zone);
export const changeZone = (id: number, change: ZoneRuleChange) => api.patch<ZoneRule>(`/zone-rules/${id}`, change);
export const removeZone = (id: number) => api.delete<ZoneRule>(`/zone-rules/${id}`);

export const listFloodReports = (filters: FloodFilters) => api.page<StaffFloodReport>('/flood-reports', floodsQuery(filters));

/** Admin only. */
export const removeFloodReport = (id: number, reason: string) => api.delete(`/flood-reports/${id}`, { reason });
