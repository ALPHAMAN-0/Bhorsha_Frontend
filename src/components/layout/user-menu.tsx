'use client';

import { LoaderCircle, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useLogout, useSession } from '@/features/identity/hooks';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { cn } from '@/lib/cn';
import { ButtonLink } from '../ui/button';
import { Skeleton } from '../ui/feedback';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');
}

/** `accountBelow`: on a phone the link to the account is in the bar at the bottom, and the header has no room for a second one. */
type Look = { dark?: boolean; accountBelow?: boolean };

export const UserMenuSkeleton = ({ dark = false, accountBelow = false }: Look) => (
  <Skeleton className={cn('h-10', accountBelow ? 'w-9 md:w-32' : 'w-20 sm:w-32', dark && 'opacity-20')} />
);

/** Who is logged in, the way to their account, and the way out. `dark`: on the menu of the ops console. */
export function UserMenu({ dark = false, accountBelow = false }: Look) {
  const { data: user, isPending } = useSession();
  const logout = useLogout();

  if (isPending) return <UserMenuSkeleton dark={dark} accountBelow={accountBelow} />;
  if (!user) return <ButtonLink href="/login" size="sm">Log in</ButtonLink>;

  const LogOutIcon = logout.isPending ? LoaderCircle : LogOut;
  const button = cn(
    'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
    dark ? 'hover:bg-white/10 focus-visible:outline-white' : 'hover:bg-subtle focus-visible:outline-focus',
  );
  return (
    <div className="flex min-w-0 items-center gap-1">
      <Link
        href="/account"
        className={cn('flex min-w-0 flex-1 items-center gap-2.5 rounded-full', !dark && 'sm:pr-3', accountBelow && 'max-md:hidden', button)}
        title="Your account"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-tint text-sm font-semibold text-brand-deep">
          {initials(user.fullName)}
        </span>
        <span className="hidden min-w-0 sm:block">
          <span className={cn('block max-w-40 truncate text-sm leading-4.5 font-semibold', dark ? 'text-white' : 'text-ink')}>{user.fullName}</span>
          <span className={cn('mt-0.5 block truncate text-xs font-medium', dark ? 'text-menu-icon' : 'text-muted')}>{ROLE_LABEL[user.role]}</span>
        </span>
      </Link>
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        aria-busy={logout.isPending || undefined}
        aria-label="Log out"
        title="Log out"
        className={cn('grid size-9 shrink-0 place-items-center rounded-full', dark ? 'text-menu-icon' : 'text-muted', button)}
      >
        <LogOutIcon className={cn('size-5', logout.isPending && 'animate-spin')} aria-hidden />
      </button>
    </div>
  );
}
