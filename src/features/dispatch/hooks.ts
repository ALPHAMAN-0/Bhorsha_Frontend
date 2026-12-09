import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getRideDispatch, listAttempts } from './api';
import { ATTEMPT_PAGE_SIZE, type DispatchFilters } from './filters';

export function useAttempts(filters: DispatchFilters) {
  return useInfiniteQuery({
    queryKey: ['dispatch', 'attempts', filters],
    queryFn: ({ pageParam }) => listAttempts(filters, pageParam, ATTEMPT_PAGE_SIZE),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    // An inspector is read while things happen: a short staleness keeps it current.
    staleTime: 5_000,
  });
}

export function useRideDispatch(rideId: number | undefined) {
  return useQuery({
    queryKey: ['dispatch', 'ride', rideId],
    queryFn: () => getRideDispatch(rideId as number),
    enabled: rideId !== undefined,
    staleTime: 5_000,
  });
}
