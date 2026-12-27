'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Gavel, History, ListChecks, Siren } from 'lucide-react';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { useLogout, useSession } from '@/features/identity/hooks';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { cn } from '@/lib/cn';

const LINKS = [
  { href: '/ops/sos', label: 'SOS alerts', icon: Siren },
  { href: '/ops/cases', label: 'Cases', icon: ListChecks },
  { href: '/ops/support', label: 'My support', icon: ListChecks },
  { href: '/ops/strikes', label: 'Strikes', icon: Gavel },
  { href: '/ops/appeals', label: 'Appeals', icon: ListChecks },
  { href: '/ops/audit-logs', label: 'Audit log', icon: History },
];

/** Standalone frame for Nasrin's ops routes; it only links to pages in this app. */
export function OpsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          <Link href="/ops" className="shrink-0" aria-label="Bhorsha support home"><Logo /></Link>
          <div className="ml-auto"><OperatorMenu /></div>
        </div>
        <nav aria-label="Support navigation" className="border-t border-slate-100 px-2 py-1">
          <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto">
            {LINKS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return <li key={href} className="shrink-0"><Link href={href} aria-current={active ? 'page' : undefined} className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap', active ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}><Icon className="size-4" aria-hidden />{label}</Link></li>;
            })}
          </ul>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}

function OperatorMenu() {
  const { data: user, isPending } = useSession();
  const logout = useLogout();
  if (isPending) return <span className="block h-9 w-28 animate-pulse rounded-lg bg-slate-200" />;
  if (!user) return <Link href="/login" className="text-sm font-medium text-teal-800">Log in</Link>;
  return (
    <div className="flex items-center gap-2">
      <div className="hidden text-right leading-tight sm:block"><p className="text-sm font-medium text-slate-900">{user.fullName}</p><p className="text-xs text-slate-500">{ROLE_LABEL[user.role]}</p></div>
      <Button variant="ghost" size="sm" onClick={() => logout.mutate()} loading={logout.isPending}>Log out</Button>
    </div>
  );
}
