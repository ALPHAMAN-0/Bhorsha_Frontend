import type { Metadata } from 'next';
import Link from 'next/link';
import { type ComponentProps, type ReactNode, Suspense } from 'react';
import { Card } from '@/components/ui/card';
import { TextLink } from '@/components/ui/text-link';
import { Greeting, GreetingSkeleton } from '@/features/dashboard/components/greeting';
import { AppealsWaiting, DriversOnline, FigureSkeleton, OpenCases, RidesNow } from '@/features/dashboard/components/stats';
import { WaitingCases } from '@/features/dashboard/components/waiting-cases';
import { appealsToDecideRead, casesToDoRead, verifiedDriversRead } from '@/features/dashboard/reads';
import { RowsSkeleton } from '@/features/ops/list-skeleton';
import { opsLiveRead } from '@/features/realtime/reads';
import { Prefetch } from '@/lib/api/prefetch';

export const metadata: Metadata = { title: 'Dashboard' };

/** O02: what needs attention now. Each number arrives by itself, so a slow answer holds back only its own card. */
export default function OpsDashboardPage() {
  return (
    <>
      <Suspense fallback={<GreetingSkeleton />}>
        <Prefetch>
          <Greeting />
        </Prefetch>
      </Suspense>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Rides now" href="/ops/live" reads={[opsLiveRead]}>
          <RidesNow />
        </StatCard>
        <StatCard label="Drivers online" href="/ops/live" reads={({ role }) => (role === 'ADMIN' ? [opsLiveRead, verifiedDriversRead] : [opsLiveRead])}>
          <DriversOnline />
        </StatCard>
        <StatCard label="Open cases" href="/ops/cases?status=OPEN" reads={[casesToDoRead]}>
          <OpenCases />
        </StatCard>
        <StatCard label="Appeals waiting" href="/ops/appeals" reads={[appealsToDecideRead]}>
          <AppealsWaiting />
        </StatCard>
      </ul>

      {/* The two charts of the Admin dashboard go here. */}

      <section aria-labelledby="waiting-cases" className="mt-6">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 id="waiting-cases" className="text-card font-semibold text-ink">
            Cases waiting for you
          </h2>
          <TextLink href="/ops/cases" aria-label="See all cases" className="text-sm">
            See all
          </TextLink>
        </div>
        <Suspense
          fallback={
            <Card aria-busy>
              <RowsSkeleton rows={3} />
            </Card>
          }
        >
          <Prefetch reads={[casesToDoRead]}>
            <WaitingCases />
          </Prefetch>
        </Suspense>
      </section>
    </>
  );
}

/** The label is part of the static page. */
function StatCard({ label, href, reads, children }: { label: string; href: string; reads: ComponentProps<typeof Prefetch>['reads']; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className="block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
        <Card className="h-full px-4 py-4 transition-colors hover:border-focus sm:px-5">
          <span className="block text-sm font-medium text-muted">{label}</span>
          <Suspense fallback={<FigureSkeleton />}>
            <Prefetch reads={reads}>{children}</Prefetch>
          </Suspense>
        </Card>
      </Link>
    </li>
  );
}
