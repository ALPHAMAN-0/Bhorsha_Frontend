import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageSkeleton } from '@/components/ui/feedback';
import { RiderSos } from '@/features/rider/components/rider-safety';

export const metadata: Metadata = { title: 'SOS' };

export default function RiderSosPage() {
  return (
    <AppShell area="rider">
      <Suspense fallback={<PageSkeleton />}>
        <RiderSos />
      </Suspense>
    </AppShell>
  );
}
