import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/layout/page-header';
import { SosButton } from '@/features/safety/components/sos-button';
import { RideHistoryView } from '@/features/trips/components/ride-history-view';

export const metadata: Metadata = { title: 'My rides' };

export default function RiderRidesPage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <PageHeader
        title="My rides"
        description="Your booked and shared rides, receipts, locked fares and driver ratings."
      />
      <RideHistoryView />
    </AppShell>
  );
}
