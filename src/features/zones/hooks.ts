import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { changeZone, createZone, listFloodReports, listZones, removeFloodReport, removeZone } from './api';
import type { ZoneRuleChange } from './types';
import type { FloodFilters, ZoneFilters } from './zones';

const ZONES = ['zone-rules'];
const FLOODS = ['flood-reports', 'staff'];

export function useZones(filters: ZoneFilters) {
  return useQuery({ queryKey: [...ZONES, filters], queryFn: () => listZones(filters), placeholderData: keepPreviousData });
}

export function useFloodReports(filters: FloodFilters) {
  return useQuery({ queryKey: [...FLOODS, filters], queryFn: () => listFloodReports(filters), placeholderData: keepPreviousData });
}

/** Loads the list again also after a refusal: another officer may have removed the row. */
function useChange<T>(key: string[], mutationFn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => queryClient.invalidateQueries({ queryKey: key }) });
}

export const useCreateZone = () => useChange(ZONES, createZone);
export const useChangeZone = () => useChange(ZONES, ({ id, ...change }: ZoneRuleChange & { id: number }) => changeZone(id, change));
export const useRemoveZone = () => useChange(ZONES, removeZone);
export const useRemoveFloodReport = () => useChange(FLOODS, ({ id, reason }: { id: number; reason: string }) => removeFloodReport(id, reason));
