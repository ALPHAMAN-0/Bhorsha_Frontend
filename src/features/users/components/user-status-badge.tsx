import { StatusBadge } from '@/components/ui/badge';
import { type User, userStatus } from '@/features/identity/types';

/** ACTIVE is red for a strike but good news for an account. */
export function UserStatusBadge({ user }: { user: Pick<User, 'isActive' | 'suspendedUntil'> }) {
  const status = userStatus(user);
  return <StatusBadge status={status} tone={status === 'ACTIVE' ? 'green' : undefined} />;
}
