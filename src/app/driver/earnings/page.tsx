import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { DriverEarningsView } from '@/features/ledger/components/earnings-summary';

export const metadata: Metadata = { title: 'Earnings' };

export default function DriverEarningsPage() {
  return (
    <>
      <PageHeader title="Earnings" description="What you earned, what you owe, and every entry behind it." />
      <DriverEarningsView />
    </>
  );
}
