'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { FileText, Gauge, Headset, Map, Siren, ShieldAlert, Car, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLogout, useSession } from '@/features/identity/hooks';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { cn } from '@/lib/cn';

const LINKS = [
  { href: '/ops', label: 'Dashboard', icon: Gauge },
  { href: null, label: 'Live map', icon: Map },
  { href: '/ops/sos', label: 'SOS alerts', icon: Siren },
  { href: null, label: 'Rides', icon: Car },
  { href: '/ops/cases', label: 'Cases', icon: Headset },
  { href: '/ops/strikes', label: 'Strikes and appeals', icon: ShieldAlert },
  { href: '/ops/audit-logs', label: 'Audit log', icon: FileText },
] as const;

const PREVIEW_LINKS: Readonly<Record<string, string>> = {
  '/ops/sos': '/preview/sos',
  '/ops/cases': '/preview/cases',
  '/ops/strikes': '/preview/strikes',
  '/ops/appeals': '/preview/strikes',
  '/ops/audit-logs': '/preview/audit-logs',
};

/** The address of the dashboard is the start of every other one. The appeals belong to the link of the strikes. */
function isActive(pathname: string, target: string): boolean {
  const path = pathname.replace(/^\/(ops|preview)\/appeals/, '/$1/strikes');
  return path === target || (target !== '/ops' && path.startsWith(`${target}/`));
}

/** Standalone sidebar and frame for the support operations pages. */
export function OpsShell({ children, previewOperator = false }: { children: ReactNode; previewOperator?: boolean }) {
  const pathname = usePathname();
  return (
    <div className="min-h-dvh bg-[#f7f9fa] md:flex">
      <aside className="z-30 flex w-full shrink-0 flex-col bg-[#0d4641] text-white md:fixed md:inset-y-0 md:left-0 md:w-[214px]">
        <Link href={previewOperator ? '/preview/cases' : '/ops'} className="flex h-[74px] shrink-0 items-center px-5" aria-label="Bhorsha support home">
          <span className="inline-flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg bg-white text-[#0d6d63]"><ShieldCheck className="size-6" aria-hidden /></span>
            <span className="leading-tight"><span className="block text-base font-semibold tracking-tight text-white">Bhorsha</span><span className="block text-[10px] font-medium text-teal-100/85">ভরসা</span></span>
          </span>
        </Link>
        <nav aria-label="Support navigation" className="min-w-0 flex-1 px-2 pb-2 md:overflow-y-auto">
          <ul className="flex gap-1 overflow-x-auto md:flex-col md:gap-1">
            {LINKS.map(({ href, label, icon: Icon }) => {
              const target = href === null ? null : previewOperator ? PREVIEW_LINKS[href] ?? null : href;
              const active = target !== null && isActive(pathname, target);
              const classes = cn(
                'flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors',
                active ? 'bg-[#087f73] text-white' : target ? 'text-teal-50/90 hover:bg-white/10' : 'text-teal-100/75',
              );
              return (
                <li key={label} className="shrink-0">
                  {target ? <Link href={target} aria-current={active ? 'page' : undefined} className={classes}><Icon className="size-4 shrink-0" aria-hidden />{label}</Link> : <span className={classes} aria-disabled="true"><Icon className="size-4 shrink-0" aria-hidden />{label}</span>}
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="hidden shrink-0 px-2 pb-2 md:block"><OperatorMenu previewOperator={previewOperator} /></div>
      </aside>
      <main className="min-w-0 flex-1 md:ml-[214px]">
        <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 sm:py-6">
          {previewOperator && <p role="note" className="mb-4 rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">Preview with made-up people and numbers. Nothing here is real, and nothing is saved.</p>}
          {children}
        </div>
      </main>
    </div>
  );
}

function OperatorMenu({ previewOperator }: { previewOperator: boolean }) {
  const { data: user, isPending } = useSession(!previewOperator);
  const logout = useLogout();
  const name = user?.fullName ?? (previewOperator ? 'Mahbuba Nasrin' : null);
  const role = user?.role ? ROLE_LABEL[user.role] : previewOperator ? 'Support Officer' : null;
  if (isPending && !previewOperator) return <span className="block h-14 animate-pulse rounded-xl bg-white/10" />;
  if (!name || !role) return <Link href="/login" className="block rounded-xl bg-[#0b514b] px-3 py-3 text-sm text-white">Log in to support</Link>;
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl bg-[#0b514b] px-2.5 py-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d1eee9] text-xs font-semibold text-[#0d514a]">{initials}</span>
      <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-xs font-semibold">{name}</span><span className="block truncate text-[11px] text-teal-100/80">{role}</span></span>
      {user && <Button variant="ghost" size="sm" onClick={() => logout.mutate()} loading={logout.isPending} className="px-1.5 text-white hover:bg-white/10">Out</Button>}
    </div>
  );
}
