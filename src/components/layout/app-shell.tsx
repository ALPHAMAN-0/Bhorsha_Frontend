import Link from 'next/link';
import { type ReactNode, Suspense } from 'react';
import { AreaNav, NavLinks } from './area-nav';
import { Logo } from './logo';
import type { Area } from './nav-config';
import { UserMenu } from './user-menu';

/** The frame of the rider, driver and account pages, with their few links in the header. The ops console has OpsShell. */
export function AppShell({ area, actions, children }: { area: Exclude<Area, 'ops'>; actions?: ReactNode; children: ReactNode }) {
  const links = (
    <Suspense fallback={<NavLinks area={area} layout="row" />}>
      <AreaNav area={area} layout="row" />
    </Suspense>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          {/* "/" sends each role to its home, so there is nothing to prefetch. */}
          <Link href="/" prefetch={false} className="shrink-0" aria-label="Bhorsha Ride home">
            <Logo />
          </Link>
          <div className="hidden min-w-0 flex-1 md:block">{links}</div>
          <div className="ml-auto flex items-center gap-2">
            {actions}
            <UserMenu />
          </div>
        </div>
        <div className="border-t border-line px-2 py-1 md:hidden">{links}</div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}
