'use client';

import { useSyncExternalStore } from 'react';
import { useSession } from './hooks';
import type { Role } from './types';

const never = () => () => {};

/**
 * The role of the signed-in user, once it is known and React has taken over the page. The server
 * renders without it, so anything shown to one role only must wait: a part of the page that
 * hydrates after the session has loaded would otherwise not match the server's HTML.
 */
export function useRole(): Role | undefined {
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const { data: user } = useSession();
  return hydrated ? user?.role : undefined;
}
