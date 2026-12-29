import type { Metadata } from 'next';
import Link from 'next/link';
import { Banknote, LayoutDashboard } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/layout/page-header';
import { SosButton } from '@/features/safety/components/sos-button';
import { RideHistoryView } from '@/features/trips/components/ride-history-view';

export const metadata: Metadata = { title: 'My rides' };

export default function RiderRidesPage() {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      <PageHeader
        title="My rides"
        description="Your booked and shared rides, receipts, locked fares and driver ratings."
      />
      <div className="mb-5 flex flex-wrap gap-3">
        <Link href="/rider/payments" className="inline-flex items-center gap-2 rounded-full border border-[#0B7266]/30 bg-white px-4 py-2 text-sm font-bold text-[#0B7266] transition hover:bg-[#0B7266]/10">
          <Banknote className="size-4" aria-hidden /> Payments
        </Link>
        <Link href="/rider/dashboard" className="inline-flex items-center gap-2 rounded-full border border-[#0B7266]/30 bg-white px-4 py-2 text-sm font-bold text-[#0B7266] transition hover:bg-[#0B7266]/10">
          <LayoutDashboard className="size-4" aria-hidden /> Dashboard
        </Link>
      </div>
      <RideHistoryView />
    </AppShell>
  );
}
