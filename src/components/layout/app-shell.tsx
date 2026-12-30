import Link from 'next/link';
import { type ReactNode, Suspense } from 'react';
import { cn } from '@/lib/cn';
import { Logo } from './logo';
import type { Area } from './nav-config';
import { BottomLinks, RiderBottomNav } from './rider-bottom-nav';
import { SessionMenu, SessionNav } from './session-parts';

/**
 * The frame of the rider, driver and account pages, with their few links in the header. The rider app
 * has them at the bottom of a phone, where the thumb is. The ops console has OpsShell.
 */
export function AppShell({ area, actions, children }: { area: Exclude<Area, 'ops'>; actions?: ReactNode; children: ReactNode }) {
  const links = <SessionNav area={area} layout="row" />;
  const linksBelow = area === 'rider';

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
            <SessionMenu accountBelow={linksBelow} />
          </div>
        </div>
        {!linksBelow && <div className="border-t border-line px-2 py-1 md:hidden">{links}</div>}
      </header>
      <main className={cn('mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8', linksBelow && 'max-md:pb-28')}>{children}</main>
      {linksBelow && (
        <Suspense fallback={<BottomLinks />}>
          <RiderBottomNav />
        </Suspense>
      )}
    </div>
  );
}
