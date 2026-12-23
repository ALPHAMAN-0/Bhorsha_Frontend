'use client';

import { useHydrated } from '@/components/ui/use-hydrated';
import { useSession } from './hooks';
import type { Role } from './types';

/** The role of the signed-in user, once it is known and React has taken over the page (see useHydrated). */
export function useRole(): Role | undefined {
  const hydrated = useHydrated();
  const { data: user } = useSession();
  return hydrated ? user?.role : undefined;
}
