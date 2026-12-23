import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';

/** GET /users/:id/suspensions (Support and Admin): what three strikes led to. */
export interface UserSuspension {
  id: number;
  userId: number;
  reason: string;
  strikeCount: number;
  startsAt: string;
  endsAt: string;
  liftedAt: string | null;
  liftedReason: string | null;
  active: boolean;
  strikeIds: number[];
}

export const SUSPENSION_PAGE_SIZE = 10;

export function useUserSuspensions(userId: number, page: number) {
  return useQuery({
    // Under ['users', id], so a change to the user loads them again.
    queryKey: ['users', userId, 'suspensions', page],
    queryFn: () => api.page<UserSuspension>(`/users/${userId}/suspensions`, { page, limit: SUSPENSION_PAGE_SIZE }),
  });
}
