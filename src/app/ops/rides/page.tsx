import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { OpsRidesView } from '@/features/trips/components/ops-rides-view';

export const metadata: Metadata = { title: 'Rides' };

export default function OpsRidesPage() {
  return (
    <AppShell area="ops">
      <OpsRidesView />
    </AppShell>
  );
}
