import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { SosButton } from '@/features/safety/components/sos-button';
import { RiderPayments } from '@/features/rider/components/rider-payments';

export const metadata: Metadata = { title: 'Payments' };

export default function RiderPaymentsPage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <RiderPayments />
    </AppShell>
  );
}
