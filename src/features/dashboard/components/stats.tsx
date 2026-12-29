'use client';

import { Skeleton } from '@/components/ui/feedback';
import { useHydrated } from '@/components/ui/use-hydrated';
import { useRole } from '@/features/identity/use-role';
import { useNow } from '@/features/ops/use-now';
import { opsLiveRead } from '@/features/realtime/reads';
import { useRead } from '@/lib/api/use-read';
import { cn } from '@/lib/cn';
import { appealsWaiting, driversNow, openCases, ridesNow, type Stat } from '../dashboard';
import { appealsToDecideRead, casesToDoRead, verifiedDriversRead } from '../reads';

/** How often the numbers are read again while the page is open. */
const LIVE = { refetchInterval: 30_000 };
const QUEUE = { refetchInterval: 60_000 };

export function RidesNow() {
  return <Figure query={useRead(opsLiveRead, LIVE)}>{ridesNow}</Figure>;
}

export function DriversOnline() {
  const admin = useRole() === 'ADMIN';
  const verified = useRead(verifiedDriversRead, { enabled: admin }).data?.meta.total;
  return <Figure query={useRead(opsLiveRead, LIVE)}>{(live) => driversNow(live, admin ? verified : undefined)}</Figure>;
}

export function OpenCases() {
  const now = useNow(60_000);
  return <Figure query={useRead(casesToDoRead, QUEUE)}>{(cases) => openCases(cases, now)}</Figure>;
}

export function AppealsWaiting() {
  const now = useNow(60_000);
  return <Figure query={useRead(appealsToDecideRead, QUEUE)}>{(appeals) => appealsWaiting(appeals, now)}</Figure>;
}

function Figure<T>({ query: { data, error }, children }: { query: { data: T | undefined; error: unknown }; children: (data: T) => Stat }) {
  const hydrated = useHydrated();
  if (!hydrated || (data === undefined && !error)) return <FigureSkeleton />;
  const { value, note, late } = data === undefined ? { value: '—', note: 'Could not load this', late: false } : children(data);
  return (
    <>
      <span className="mt-1.5 block text-figure font-bold text-ink">{value}</span>
      <span className={cn('mt-1.5 block text-note', late ? 'font-semibold text-danger' : 'text-muted')}>{note}</span>
    </>
  );
}

export const FigureSkeleton = () => (
  <>
    <Skeleton className="mt-1.5 h-8.5 w-16" />
    <Skeleton className="mt-1.5 h-4.5 w-28" />
  </>
);
