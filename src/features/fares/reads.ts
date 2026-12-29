import { VEHICLE_TYPES, type VehicleType } from '@/features/fleet/types';
import type { Page } from '@/lib/api/client';
import type { Read } from '@/lib/api/read';
import type { FareHistoryFilters } from './fares';
import type { FareRule } from './types';

/** As in the design: the dearest first. */
const ORDER: VehicleType[] = ['CAR', 'CNG', 'BIKE'];

/** The prices in use now, one rule for each vehicle type (Admin). */
export const fareRulesRead: Read<FareRule[]> = {
  queryKey: ['fare-rules', 'current'],
  load: async (api) => {
    const { items } = await api.page<FareRule>('/fare-rules', { limit: VEHICLE_TYPES.length });
    return items.sort((a, b) => ORDER.indexOf(a.vehicleType) - ORDER.indexOf(b.vehicleType));
  },
};

/** Every version, newest first (Admin). */
export const fareHistoryRead = (filters: FareHistoryFilters): Read<Page<FareRule>> => ({
  queryKey: ['fare-rules', 'history', filters],
  load: (api) => api.page('/fare-rules/history', { ...filters, limit: 10 }),
});
