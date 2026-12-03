import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/layout/page-header';
import { SosButton } from '@/features/safety/components/sos-button';
import { BookRideWorkspace } from '@/features/trips/components/book-ride-workspace';

export const metadata: Metadata = { title: 'Book a ride' };

export default function RiderBookPage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <PageHeader
        title="Book a ride"
        description="Get an upfront quote capped at the BRTA legal ceiling, lock your fare, and track your trip."
      />
      <BookRideWorkspace />
    </AppShell>
  );
}
