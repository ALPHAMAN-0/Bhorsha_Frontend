import type { UpdateUserInput, User, UserFilters, UserStatus } from '@/features/identity/types';
import { ROLES } from '@/lib/auth/roles';
import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';

export const USER_STATUSES = ['ACTIVE', 'SUSPENDED', 'DEACTIVATED'] as const satisfies readonly UserStatus[];
/** What the pages call them. */
export const STATUS_NAME: Record<UserStatus, string> = { ACTIVE: 'Active', SUSPENDED: 'Paused', DEACTIVATED: 'Closed' };
export const USER_PAGE_SIZE = 20;

export function parseUserFilters(params: ParamSource): UserFilters {
  return {
    page: positiveInt(params.get('page')) ?? 1,
    limit: USER_PAGE_SIZE,
    role: oneOf(params.get('role'), ROLES),
    status: oneOf(params.get('status'), USER_STATUSES),
  };
}

export function userFiltersToSearch(filters: UserFilters): string {
  return toSearch({ role: filters.role, status: filters.status, page: filters.page === 1 ? undefined : filters.page });
}

/** The roles an Admin can give this user. The API refuses changes to or from DRIVER, and to your own role. */
export function assignableRoles(user: Pick<User, 'id' | 'role'>, myId: number | undefined): Array<'RIDER' | 'SUPPORT' | 'ADMIN'> {
  return user.role === 'DRIVER' || user.id === myId ? [] : ['RIDER', 'SUPPORT', 'ADMIN'];
}

/** Only what was changed: the API refuses an empty change, and an unchanged email must not be sent again. */
export function userChanges(user: User, checked: { fullName: string; email?: string; role: User['role'] }): UpdateUserInput {
  const email = checked.email ?? null;
  return {
    ...(checked.fullName !== user.fullName ? { fullName: checked.fullName } : {}),
    ...(email !== user.email ? { email } : {}),
    ...(checked.role !== user.role ? { role: checked.role } : {}),
  };
}
