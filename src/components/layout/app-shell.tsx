import Link from 'next/link';
import { type ReactNode, Suspense } from 'react';
import { AreaNav, NavLinks } from './area-nav';
import { RiderBottomNav } from './rider-bottom-nav';
import { Logo } from './logo';
import type { Area } from './nav-config';
import { UserMenu } from './user-menu';

/**
 * The frame of every signed-in page. Rider, driver and account put their few
 * links in the header; the ops console gets a dark teal sidebar instead.
 * Content runs the full width of the screen with 40px side padding on desktop.
 */
export function AppShell({ area, actions, children }: { area: Area; actions?: ReactNode; children: ReactNode }) {
  if (area === 'ops') {
    return (
      <div className="flex min-h-dvh bg-[#f7f8f5]">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-[#0B7266] px-4 py-6 text-white lg:flex">
          <Link href="/ops" className="flex items-center gap-3 px-2" aria-label="Bhorsha ops home">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-xl leading-none font-bold text-[#0B7266]" aria-hidden>
              ভ
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-bold tracking-tight">Bhorsha</span>
              <span className="block text-sm text-teal-100/80">ভরসা</span>
            </span>
          </Link>
          <div className="mt-8 min-h-0 flex-1 overflow-y-auto">
            <Suspense fallback={<NavLinks area="ops" layout="column" />}>
              <AreaNav area="ops" layout="column" />
            </Suspense>
          </div>
          <div className="mt-6 flex items-center gap-3 border-t border-white/15 px-2 pt-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 text-sm font-bold" aria-hidden>
              FI
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold">Farhana Islam</span>
              <span className="block text-xs text-teal-100/80">Support Officer</span>
            </span>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur lg:hidden">
            <div className="flex h-16 w-full items-center gap-4 px-4 sm:px-6">
              <Link href="/ops" className="shrink-0" aria-label="Bhorsha Ride home">
                <Logo />
              </Link>
              <div className="ml-auto flex items-center gap-2">
                {actions}
                <UserMenu />
              </div>
            </div>
            <div className="border-t border-slate-100 px-2 py-1">
              <Suspense fallback={<NavLinks area="ops" layout="row" />}>
                <AreaNav area="ops" layout="row" />
              </Suspense>
            </div>
          </header>
          <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            {actions && <div className="mb-4 hidden justify-end lg:flex">{actions}</div>}
            {children}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#f7f8f5]">
      <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur">
        <div className="flex h-16 w-full items-center gap-4 px-4 sm:px-6 lg:px-10">
          <Link href="/" className="shrink-0" aria-label="Bhorsha Ride home">
            <Logo />
          </Link>
          <div className="hidden min-w-0 flex-1 md:block">
            <Suspense fallback={<NavLinks area={area} layout="row" />}>
              <AreaNav area={area} layout="row" />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {actions}
            {area !== 'rider' && <UserMenu />}
          </div>
        </div>
        {area !== 'rider' && (
          <div className="border-t border-slate-100 px-2 py-1 md:hidden">
            <Suspense fallback={<NavLinks area={area} layout="row" />}>
              <AreaNav area={area} layout="row" />
            </Suspense>
          </div>
        )}
      </header>

      <main className={area === 'rider' ? 'w-full flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-6 lg:px-10 lg:py-8' : 'w-full flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8'}>
        {children}
      </main>
      {area === 'rider' && (
        <Suspense fallback={null}>
          <RiderBottomNav />
        </Suspense>
      )}
    </div>
  );
}
