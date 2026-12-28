'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useRole } from '@/features/identity/use-role';
import { cn } from '@/lib/cn';
import { activeHref, type Area, NAV, type NavItem } from './nav-config';

type Layout = 'row' | 'column';

/** The links of one area. Without `pathname` (the Suspense fallback) nothing is highlighted. */
export function NavLinks({ area, layout, pathname }: { area: Area; layout: Layout; pathname?: string }) {
  const role = useRole();
  const items = NAV[area].filter((item) => !item.adminOnly || role === 'ADMIN');
  const current = pathname ? activeHref(items, pathname) : undefined;
  const list = { current, dark: area === 'ops', layout };

  if (layout === 'row') {
    return (
      <nav aria-label="Main">
        <NavList {...list} items={items} />
      </nav>
    );
  }
  const adminItems = items.filter((item) => item.adminOnly);
  return (
    <nav aria-label="Main">
      <NavList {...list} items={items.filter((item) => !item.adminOnly)} />
      {adminItems.length > 0 && (
        <>
          <p className="mt-4 mb-2.5 px-3.5 text-[0.6875rem] leading-4 font-bold tracking-[0.05rem] text-menu-label uppercase" aria-hidden>
            Admin only
          </p>
          <NavList {...list} items={adminItems} label="Admin only" />
        </>
      )}
    </nav>
  );
}

function NavList({
  items,
  current,
  dark,
  layout,
  label,
}: {
  items: NavItem[];
  current: string | undefined;
  dark: boolean;
  layout: Layout;
  label?: string;
}) {
  const row = layout === 'row';
  const ref = useRef<HTMLUListElement>(null);
  // The ops links do not all fit on a phone or a low screen: bring the current one into sight.
  // jsdom has no scrollIntoView.
  useEffect(() => {
    ref.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [current]);

  return (
    <ul ref={ref} aria-label={label} className={cn('flex gap-1', row ? 'overflow-x-auto' : 'flex-col')}>
      {items.map(({ href, label: text, icon: Icon }) => {
        const active = href === current;
        return (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              prefetch={href === '/' ? false : undefined}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center text-sm font-semibold whitespace-nowrap transition-colors',
                'focus-visible:outline-2 focus-visible:-outline-offset-2',
                row ? 'h-10 gap-2 rounded-full px-3.5' : 'h-11 scroll-my-3 gap-3 rounded-[0.625rem] px-3.5',
                dark ? 'focus-visible:outline-white' : 'focus-visible:outline-focus',
                dark && (active ? 'bg-brand text-white' : 'text-menu-text hover:bg-menu-box hover:text-white'),
                !dark && (active ? 'bg-brand-pale text-brand' : 'text-muted hover:bg-subtle hover:text-ink'),
              )}
            >
              {/* A phone has room for the words of a row, not for the icons as well. */}
              <Icon className={cn('size-5 shrink-0', row && 'max-sm:hidden', dark && !active && 'text-menu-icon')} aria-hidden />
              {text}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Highlights the current page. usePathname suspends on [id] pages, so this sits in a Suspense boundary. */
export function AreaNav({ area, layout }: { area: Area; layout: Layout }) {
  const pathname = usePathname();
  return <NavLinks area={area} layout={layout} pathname={pathname} />;
}
