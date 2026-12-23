import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLiveSocket } from '@/features/realtime/use-live-socket';
import { api } from '@/lib/api/client';
import { pollMs } from './sos';
import type { Sos } from './types';

export const SOS_PAGE_SIZE = 20;

/** GET /sos, newest first. */
export function useSosList(page: number, poll?: (items: Sos[]) => number) {
  return useQuery({
    queryKey: ['sos', page],
    queryFn: () => api.page<Sos>('/sos', { page, limit: SOS_PAGE_SIZE }),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => poll?.(query.state.data?.items ?? []) ?? false,
    // An officer may be looking at another window.
    refetchIntervalInBackground: true,
  });
}

/**
 * The newest alerts, kept up to date on every ops page. The socket's `sos:alert` is only the sign to
 * read the list again; every connection reads it too, because events sent before it are lost.
 */
export function useSosWatch() {
  const queryClient = useQueryClient();
  const readAgain = () => void queryClient.invalidateQueries({ queryKey: ['sos'] });
  const { status } = useLiveSocket('ops', {
    onConnect: readAgain,
    onEvent: (event) => {
      if (event === 'sos:alert') readAgain();
    },
  });
  return useSosList(1, (items) => pollMs(items, status === 'live', Date.now()));
}
