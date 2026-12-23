import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { VEHICLE_TYPES } from '@/features/fleet/types';
import { api } from '@/lib/api/client';
import { FARE_HISTORY_PAGE_SIZE, type FareHistoryFilters } from './fares';
import type { FareChange, FareRule } from './types';

/** The prices in use now, one rule for each vehicle type (Admin). */
export function useFareRules() {
  return useQuery({
    queryKey: ['fare-rules', 'current'],
    queryFn: async () => {
      const { items } = await api.page<FareRule>('/fare-rules', { limit: VEHICLE_TYPES.length });
      return items.sort((a, b) => VEHICLE_TYPES.indexOf(a.vehicleType) - VEHICLE_TYPES.indexOf(b.vehicleType));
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
