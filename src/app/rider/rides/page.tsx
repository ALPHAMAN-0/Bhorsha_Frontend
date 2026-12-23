import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { RideHistoryView } from '@/features/trips/components/ride-history-view';

export const metadata: Metadata = { title: 'My rides' };

export default function RiderRidesPage() {
  return (
    <>
      <PageHeader
        title="My rides"
        description="Your booked and shared rides, receipts, locked fares and driver ratings."
      />
      <RideHistoryView />
    </>
  );
}
