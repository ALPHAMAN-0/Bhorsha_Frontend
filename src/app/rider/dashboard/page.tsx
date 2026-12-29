import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { SosButton } from '@/features/safety/components/sos-button';
import { RiderDashboard } from '@/features/rider/components/rider-dashboard';

export const metadata: Metadata = { title: 'Rider dashboard' };

export default function RiderDashboardPage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <RiderDashboard />
    </AppShell>
  );
}
