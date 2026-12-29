import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageSkeleton } from '@/components/ui/feedback';
import { SosButton } from '@/features/safety/components/sos-button';
import { RidesGoingYourWay } from '@/features/rider/components/rider-safety';

export const metadata: Metadata = { title: 'Rides going your way' };

export default function RidesGoingYourWayPage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <Suspense fallback={<PageSkeleton />}>
        <RidesGoingYourWay />
      </Suspense>
    </AppShell>
  );
}
