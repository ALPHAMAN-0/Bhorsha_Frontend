import Link from 'next/link';
import { type ReactNode, Suspense } from 'react';
import { AreaNav, NavLinks } from './area-nav';
import { Logo } from './logo';
import { UserMenu } from './user-menu';

/**
 * The frame of the ops console: the dark menu of the design, with the user at its foot. The design is
 * for a wide screen only. On a narrow one the menu is a bar at the top, with the links in a row.
 */
export function OpsShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-page lg:flex">
      <header className="sticky top-0 z-30 bg-menu lg:hidden">
        <div className="flex h-16 items-center justify-between gap-4 px-4">
          <Home />
          <UserMenu dark />
        </div>
        <div className="border-t border-menu-box px-2 py-1.5">
          <Suspense fallback={<NavLinks area="ops" layout="row" />}>
            <AreaNav area="ops" layout="row" />
          </Suspense>
        </div>
      </header>

      <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col bg-menu lg:flex">
        <div className="px-5 pt-5 pb-6">
          <Home />
        </div>
        {/* An Admin has more links than fit on a low screen. */}
        <div className="min-h-0 flex-1 scheme-dark overflow-y-auto px-3 pb-4">
          <Suspense fallback={<NavLinks area="ops" layout="column" />}>
            <AreaNav area="ops" layout="column" />
          </Suspense>
        </div>
        <div className="mx-3 mb-4 rounded-xl bg-menu-box p-2.5">
          <UserMenu dark />
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}

/** "/" sends staff to /ops, so there is nothing to prefetch. */
function Home() {
  return (
    <Link href="/" prefetch={false} className="inline-block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white" aria-label="Bhorsha Ride home">
      <Logo dark />
    </Link>
  );
}
