'use client';

import { useSession } from './hooks';
import type { Role } from './types';

/** The role of the signed-in user, once it is known. */
export function useRole(): Role | undefined {
  return useSession().data?.role;
}
