import { Suspense } from 'react';
import { Prefetch } from '@/lib/api/prefetch';
import { AreaNav, NavLinks } from './area-nav';
import type { Area } from './nav-config';
import { UserMenu, UserMenuSkeleton } from './user-menu';

/*
 * The two parts of a page's frame that depend on who is logged in. The rest of the frame is static.
 * These follow in the same answer: the name and the links of the role are there without a request.
 */

export function SessionMenu(look: { dark?: boolean; accountBelow?: boolean }) {
  return (
    <Suspense fallback={<UserMenuSkeleton {...look} />}>
      <Prefetch>
        <UserMenu {...look} />
      </Prefetch>
    </Suspense>
  );
}

export function SessionNav(props: { area: Area; layout: 'row' | 'column' }) {
  return (
    <Suspense fallback={<NavLinks {...props} />}>
      <Prefetch>
        <AreaNav {...props} />
      </Prefetch>
    </Suspense>
  );
}
