import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ButtonLink } from '@/components/ui/button';
import { RideHistoryView } from '@/features/trips/components/ride-history-view';

export const metadata: Metadata = { title: 'My rides' };

export default function RiderRidesPage() {
  return (
    <>
      <PageHeader
        title="My rides"
        description="Your booked and shared rides, receipts, locked fares and driver ratings."
        actions={
          // On a phone the menu at the bottom has no place for these two.
          <>
            <ButtonLink href="/rider/dashboard" variant="secondary" size="sm" className="md:hidden">
              Dashboard
            </ButtonLink>
            <ButtonLink href="/rider/payments" variant="secondary" size="sm" className="md:hidden">
              Payments
            </ButtonLink>
          </>
        }
      />
      <RideHistoryView />
    </>
  );
}
