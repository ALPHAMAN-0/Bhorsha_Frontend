import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { SosButton } from '@/features/safety/components/sos-button';
import { ReportFlood } from '@/features/rider/components/rider-safety';

export const metadata: Metadata = { title: 'Report a flood' };

export default function ReportFloodPage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <ReportFlood />
    </AppShell>
  );
}
