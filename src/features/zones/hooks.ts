import { useMutation, useQueryClient } from '@tanstack/react-query';
import { changeZone, createZone, removeFloodReport, removeZone } from './api';
import type { ZoneRuleChange } from './types';

const ZONES = ['zone-rules'];
const FLOODS = ['flood-reports', 'staff'];

/** Loads the list again also after a refusal: another officer may have removed the row. */
function useChange<T>(key: string[], mutationFn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => queryClient.invalidateQueries({ queryKey: key }) });
}

export const useCreateZone = () => useChange(ZONES, createZone);
export const useChangeZone = () => useChange(ZONES, ({ id, ...change }: ZoneRuleChange & { id: number }) => changeZone(id, change));
export const useRemoveZone = () => useChange(ZONES, removeZone);
export const useRemoveFloodReport = () => useChange(FLOODS, ({ id, reason }: { id: number; reason: string }) => removeFloodReport(id, reason));
