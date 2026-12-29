import type { InfiniteData } from '@tanstack/react-query';
import type { Read, Reader } from '@/lib/api/read';
import { attemptsQuery, type DispatchFilters, readAttemptPage } from './filters';
import type { AttemptPage, RideDispatch } from './types';

/** Newest first. The cursor of a page leads to the older offers; null is the first page. */
export async function attemptPage(api: Pick<Reader, 'page'>, filters: DispatchFilters, cursor: string | null): Promise<AttemptPage> {
  const { items, meta } = await api.page<unknown>('/dispatch/attempts', attemptsQuery(filters, cursor));
  return readAttemptPage(items, meta);
}

/** The first page, kept as useInfiniteQuery does: "Load older offers" puts the next ones behind it. */
export const attemptsRead = (filters: DispatchFilters): Read<InfiniteData<AttemptPage, string | null>> => ({
  queryKey: ['dispatch', 'attempts', filters],
  load: async (api) => ({ pages: [await attemptPage(api, filters, null)], pageParams: [null] }),
});

/** 404: there is no such ride, or it was never offered to anyone. */
export const rideDispatchRead = (rideId: number): Read<RideDispatch> => ({
  queryKey: ['dispatch', 'ride', rideId],
  load: (api) => api.get(`/dispatch/rides/${rideId}`),
});

export const dispatchReads = (filters: DispatchFilters): Array<Read<unknown>> => [
  attemptsRead(filters),
  ...(filters.rideId ? [rideDispatchRead(filters.rideId)] : []),
];
