'use client';

import { History, House, ShieldCheck, UserRound, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { activeHref, type NavItem } from './nav-config';

/** Payments and the dashboard are on the page of the trips: five links are as many as fit. */
const ITEMS: NavItem[] = [
  { href: '/rider', label: 'Home', icon: House },
  { href: '/rider/share', label: 'Share', icon: Users },
  { href: '/rider/rides', label: 'Trips', icon: History },
  { href: '/rider/safety', label: 'Safety', icon: ShieldCheck },
  { href: '/account', label: 'Account', icon: UserRound },
];

/** Pages without a link of their own belong to the page that leads to them. */
const PARENT: Record<string, string> = {
  '/rider/dashboard': '/rider/rides',
  '/rider/going-your-way': '/rider/share',
  '/rider/report-flood': '/rider/safety',
  '/rider/sos': '/rider/safety',
};

/** The links of the rider app on a phone. Without `pathname` (the Suspense fallback) nothing is highlighted. */
export function BottomLinks({ pathname }: { pathname?: string }) {
  const current = pathname ? activeHref(ITEMS, PARENT[pathname] ?? pathname) : undefined;
  return (
    <nav aria-label="Rider" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === current;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-0.5 py-2 text-xs font-semibold',
                  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
                  active ? 'text-brand' : 'text-muted',
                )}
              >
                <span className={cn('rounded-full px-3.5 py-1', active && 'bg-brand-pale')}>
                  <Icon className="size-5" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** usePathname suspends on [id] pages, so this sits in a Suspense boundary. */
export function RiderBottomNav() {
  return <BottomLinks pathname={usePathname()} />;
}
