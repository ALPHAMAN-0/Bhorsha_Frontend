'use client';

import { History, House, ShieldCheck, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

/** Design bottom nav: shown on Home and Safety only. */
const ITEMS = [
  { href: '/rider', label: 'Home', icon: House, inert: false },
  { href: '/rider/rides', label: 'Trips', icon: History, inert: false },
  { href: '/rider/safety', label: 'Safety', icon: ShieldCheck, inert: false },
  // Account is a design nav name only here; it opens no page.
  { href: '/rider/account', label: 'Account', icon: UserRound, inert: true },
] as const;

export function RiderBottomNav() {
  const pathname = usePathname();
  if (pathname !== '/rider' && pathname !== '/rider/safety') return null;
  return (
    <nav aria-label="Rider" className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-950/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon, inert }) => {
          const active = !inert && (href === '/rider' ? pathname === href : pathname.startsWith(href));
          const content = (
            <>
                <span className={cn('rounded-full px-3 py-1', active && 'bg-[#dcf2e3]')}>
                  <Icon className="size-5" aria-hidden />
                </span>
                {label}
            </>
          );
          const className = cn(
                  'flex flex-col items-center gap-1 px-2 py-2.5 text-xs font-semibold',
                  active ? 'text-[#0B7266]' : 'text-slate-500',
                );
          return (
            <li key={href}>
              {inert ? (
                <span aria-disabled="true" className={className}>{content}</span>
              ) : (
              <Link href={href} aria-current={active ? 'page' : undefined} className={className}>
                {content}
              </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
