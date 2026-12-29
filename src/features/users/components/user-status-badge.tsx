import { Badge } from '@/components/ui/badge';
import { type User, userStatus } from '@/features/identity/types';
import { formatShortDay } from '@/lib/format';

/** The API's words are ACTIVE, SUSPENDED and DEACTIVATED. */
export function UserStatusBadge({ user }: { user: Pick<User, 'isActive' | 'suspendedUntil'> }) {
  const status = userStatus(user);
  if (status === 'SUSPENDED') return <Badge tone="amber">Paused to {formatShortDay(user.suspendedUntil)}</Badge>;
  return status === 'ACTIVE' ? <Badge tone="green">Active</Badge> : <Badge>Closed</Badge>;
}
