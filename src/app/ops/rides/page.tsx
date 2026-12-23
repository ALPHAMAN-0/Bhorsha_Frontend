import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { OpsRidesView } from '@/features/trips/components/ops-rides-view';

export const metadata: Metadata = { title: 'All rides' };

export default function OpsRidesPage() {
  return (
    <>
      <PageHeader title="Rides" description="Every ride on the platform, for Support Officers and Admins." />
      <OpsRidesView />
    </>
  );
}
