import type { Suspension, User, UserFilters } from '@/features/identity/types';
import type { Page } from '@/lib/api/client';
import type { Read } from '@/lib/api/read';

/** Admin only. */
export const usersRead = (filters: UserFilters): Read<Page<User>> => ({
  queryKey: ['users', 'list', filters],
  load: (api) => api.page('/users', filters),
});

/** Admin only. */
export const userRead = (id: number): Read<User> => ({
  queryKey: ['users', id],
  load: (api) => api.get(`/users/${id}`),
});

export const suspensionsRead = (userId: number, page: number): Read<Page<Suspension>> => ({
  // Under ['users', id], so a change to the user loads them again.
  queryKey: ['users', userId, 'suspensions', page],
  load: (api) => api.page(`/users/${userId}/suspensions`, { page, limit: 10 }),
});
