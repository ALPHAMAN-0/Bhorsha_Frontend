import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/layout/page-header';
import { SosButton } from '@/features/safety/components/sos-button';
import { ShareRideHub } from '@/features/trips/components/share-ride-hub';

export const metadata: Metadata = { title: 'Share a ride' };

export default function RiderSharePage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <PageHeader
        title="Share a ride"
        description="Join a driver going your way with free seats, or answer driver invites with a locked shared fare."
      />
      <ShareRideHub />
    </AppShell>
  );
}
