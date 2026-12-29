import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { VEHICLE_TYPES, type VehicleType } from '@/features/fleet/types';
import { api } from '@/lib/api/client';
import { FARE_HISTORY_PAGE_SIZE, type FareHistoryFilters } from './fares';
import type { FareChange, FareRule } from './types';

/** As in the design: the dearest first. */
const ORDER: VehicleType[] = ['CAR', 'CNG', 'BIKE'];

/** The prices in use now, one rule for each vehicle type (Admin). */
export function useFareRules() {
  return useQuery({
    queryKey: ['fare-rules', 'current'],
    queryFn: async () => {
      const { items } = await api.page<FareRule>('/fare-rules', { limit: VEHICLE_TYPES.length });
      return items.sort((a, b) => ORDER.indexOf(a.vehicleType) - ORDER.indexOf(b.vehicleType));
    },
  });
}

/** Every version, newest first (Admin). */
export function useFareHistory(filters: FareHistoryFilters) {
  return useQuery({
    queryKey: ['fare-rules', 'history', filters],
    queryFn: () => api.page<FareRule>('/fare-rules/history', { ...filters, limit: FARE_HISTORY_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });
}

export function useChangeFareRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...change }: FareChange & { id: number }) => api.patch<FareRule>(`/fare-rules/${id}`, change),
    // Also after a refusal: another Admin may have changed the prices first.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['fare-rules'] }),
  });
}
