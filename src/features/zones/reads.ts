import type { Page } from '@/lib/api/client';
import type { Read } from '@/lib/api/read';
import type { StaffFloodReport, ZoneRule } from './types';
import { type FloodFilters, floodsQuery, type ZoneFilters, zonesQuery } from './zones';

export const zonesRead = (filters: ZoneFilters): Read<Page<ZoneRule>> => ({
  queryKey: ['zone-rules', filters],
  load: (api) => api.page('/zone-rules', zonesQuery(filters)),
});

/** The water that is there now, for a map: the newest 50 reports. */
export const liveFloodsRead: Read<Page<StaffFloodReport>> = {
  queryKey: ['flood-reports', 'staff', 'map'],
  load: (api) => api.page('/flood-reports', { active: true, limit: 50 }),
};

export const floodsRead = (filters: FloodFilters): Read<Page<StaffFloodReport>> => ({
  queryKey: ['flood-reports', 'staff', filters],
  load: (api) => api.page('/flood-reports', floodsQuery(filters)),
});
