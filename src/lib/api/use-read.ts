import { keepPreviousData, useQuery, type UseQueryOptions } from '@tanstack/react-query';
import { api } from './client';
import type { Read } from './read';

/** Reads from the API in the browser. What the server has read for the page (Prefetch) is there from the start. */
export function useRead<T>({ queryKey, load }: Read<T>, options: Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'> = {}) {
  return useQuery({ ...options, queryKey, queryFn: () => load(api) });
}

/** One page of a list. The old rows stay on the screen while the next ones load. */
export const useReadPage = <T>(read: Read<T>) => useRead(read, { placeholderData: keepPreviousData });
