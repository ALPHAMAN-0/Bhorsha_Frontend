import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageSkeleton } from '@/components/ui/feedback';
import { ChooseRide } from '@/features/rider/components/rider-home';

export const metadata: Metadata = { title: 'Choose ride' };

export default function ChooseRidePage() {
  return (
    <AppShell area="rider">
      <Suspense fallback={<PageSkeleton />}>
        <ChooseRide />
      </Suspense>
    </AppShell>
  );
}
