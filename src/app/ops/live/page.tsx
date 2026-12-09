import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { LiveConsole } from '@/features/realtime/components/live-console';

export const metadata: Metadata = { title: 'Live map' };

/** Online drivers and active rides: a snapshot from GET /ops/live, then the /ops socket. */
export default function OpsLivePage() {
  return (
    <>
      <PageHeader title="Live map" description="Online drivers and active rides in Dhaka. Positions move as drivers report them." />
      <LiveConsole />
    </>
  );
}
