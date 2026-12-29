import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/ui/feedback';
import { RiderSos } from '@/features/rider/components/rider-sos';

export const metadata: Metadata = { title: 'SOS' };

export default function RiderSosPage() {
  return (
    // The number of the ride is in the address, which is known only when the page is opened.
    <Suspense fallback={<PageSkeleton />}>
      <RiderSos />
    </Suspense>
  );
}
