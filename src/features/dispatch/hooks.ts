import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { useRead } from '@/lib/api/use-read';
import type { DispatchFilters } from './filters';
import { attemptPage, attemptsRead, rideDispatchRead } from './reads';

/** An inspector is read while things happen: a short staleness keeps it current. */
const staleTime = 5_000;

export function useAttempts(filters: DispatchFilters) {
  return useInfiniteQuery({
    queryKey: attemptsRead(filters).queryKey,
    queryFn: ({ pageParam }) => attemptPage(api, filters, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime,
  });
}

export const useRideDispatch = (rideId: number) => useRead(rideDispatchRead(rideId), { staleTime });
