'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from '@/features/identity/hooks';
import { cn } from '@/lib/cn';
import { activeHref, type Area, NAV } from './nav-config';

type Layout = 'row' | 'column';

/** The links of one area. Without `pathname` (the Suspense fallback) nothing is highlighted. */
export function NavLinks({ area, layout, pathname }: { area: Area; layout: Layout; pathname?: string }) {
  const { data: user } = useSession();
  const items = NAV[area].filter((item) => !item.adminOnly || user?.role === 'ADMIN');
  const current = pathname ? activeHref(items, pathname) : undefined;
  // The ops sidebar is dark teal, so its column links use the dark scheme.
  const dark = area === 'ops' && layout === 'column';

  return (
    <nav aria-label="Main">
      <ul className={cn('flex gap-1', layout === 'column' ? 'flex-col' : 'overflow-x-auto')}>
        {items.map(({ href, label, icon: Icon, inert }) => (
          <li key={href} className="shrink-0">
            {inert ? (
              <span
                aria-disabled="true"
                className="flex h-11 items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap text-slate-600"
              >
                <Icon className="size-4.5 shrink-0" aria-hidden />
                {label}
              </span>
            ) : (
            <Link
              href={href}
              aria-current={href === current ? 'page' : undefined}
              className={cn(
                'flex items-center gap-2.5 h-11 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
                dark
                  ? href === current
                    ? 'bg-white text-[#0B7266] font-semibold'
                    : 'text-teal-50/80 hover:bg-white/10 hover:text-white'
                  : href === current
                    ? 'bg-[#dcf2e3] text-[#0B7266]'
                    : 'text-slate-600 hover:bg-[#eef8f1] hover:text-[#10231b]',
              )}
            >
              <Icon className="size-4.5 shrink-0" aria-hidden />
              {label}
            </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Highlights the current page. usePathname suspends on [id] pages, so this sits in a Suspense boundary. */
export function AreaNav({ area, layout }: { area: Area; layout: Layout }) {
  const pathname = usePathname();
  return <NavLinks area={area} layout={layout} pathname={pathname} />;
}
