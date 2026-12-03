import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/layout/page-header';
import { OpsRidesView } from '@/features/trips/components/ops-rides-view';

export const metadata: Metadata = { title: 'All rides' };

export default function OpsRidesPage() {
  return (
    <AppShell area="ops">
      <PageHeader
        title="Rides"
        description="Platform-wide ride oversight for Support Officers and Admins."
      />
      <OpsRidesView />
    </AppShell>
  );
}
