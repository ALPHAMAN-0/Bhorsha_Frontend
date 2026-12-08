import { api } from '@/lib/api/client';
import { attemptsQuery, type DispatchFilters, readAttemptPage } from './filters';
import type { AttemptPage, RideDispatch } from './types';

export async function listAttempts(filters: DispatchFilters, cursor: string | null, limit: number): Promise<AttemptPage> {
  const page = await api.page<unknown>('/dispatch/attempts', attemptsQuery(filters, cursor, limit));
  return readAttemptPage(page.items, page.meta, limit);
}

export const getRideDispatch = (rideId: number) => api.get<RideDispatch>(`/dispatch/rides/${rideId}`);
