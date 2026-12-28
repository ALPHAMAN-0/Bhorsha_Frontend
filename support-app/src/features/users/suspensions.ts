import { useQuery } from '@tanstack/react-query';
import type { Suspension } from '@/features/identity/types';
import { api } from '@/lib/api/client';

export const SUSPENSION_PAGE_SIZE = 10;

/** GET /users/:id/suspensions (Support and Admin). */
export function useUserSuspensions(userId: number, page: number) {
  return useQuery({
    // Under ['users', id], so a change to the user loads them again.
    queryKey: ['users', userId, 'suspensions', page],
    queryFn: () => api.page<Suspension>(`/users/${userId}/suspensions`, { page, limit: SUSPENSION_PAGE_SIZE }),
  });
}
