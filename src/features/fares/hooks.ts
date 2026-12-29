import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import type { FareChange, FareRule } from './types';

export function useChangeFareRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...change }: FareChange & { id: number }) => api.patch<FareRule>(`/fare-rules/${id}`, change),
    // Also after a refusal: another Admin may have changed the prices first.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['fare-rules'] }),
  });
}
