'use client';

import { LogOut } from 'lucide-react';
import Link from 'next/link';
import { useLogout, useSession } from '@/features/identity/hooks';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { Button, ButtonLink } from '../ui/button';
import { Skeleton } from '../ui/feedback';

/** Minimal account menu: the signed-in name and role, and log out. No avatar. */
export function UserMenu() {
  const { data: user, isPending } = useSession();
  const logout = useLogout();

  if (isPending) return <Skeleton className="h-9 w-24" />;
  if (!user) return <ButtonLink href="/login" size="sm">Log in</ButtonLink>;

  return (
    <div className="flex items-center gap-1">
      <Link href="/account" className="rounded-lg px-2 py-1 text-right hover:bg-slate-100" title="Your account">
        <span className="block max-w-40 truncate text-sm font-medium text-slate-900">{user.fullName}</span>
        <span className="block text-xs text-slate-500">{ROLE_LABEL[user.role]}</span>
      </Link>
      <Button variant="ghost" size="sm" onClick={() => logout.mutate()} loading={logout.isPending} aria-label="Log out" title="Log out">
        {!logout.isPending && <LogOut className="size-4" aria-hidden />}
      </Button>
    </div>
  );
}
