import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { SosButton } from '@/features/safety/components/sos-button';
import { RiderAccount } from '@/features/rider/components/rider-account';

export const metadata: Metadata = { title: 'Account' };

export default function RiderAccountPage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <RiderAccount />
    </AppShell>
  );
}
