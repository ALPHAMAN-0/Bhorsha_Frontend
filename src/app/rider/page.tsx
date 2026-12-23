import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { BookRideWorkspace } from '@/features/trips/components/book-ride-workspace';

export const metadata: Metadata = { title: 'Book a ride' };

export default function RiderBookPage() {
  return (
    <>
      <PageHeader
        title="Book a ride"
        description="Get an upfront quote capped at the BRTA legal ceiling, lock your fare, and track your trip."
      />
      <BookRideWorkspace />
    </>
  );
}
