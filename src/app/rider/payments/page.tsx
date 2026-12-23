import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { RiderPayments } from '@/features/ledger/components/rider-payments';

export const metadata: Metadata = { title: 'Payments' };

export default function RiderPaymentsPage() {
  return (
    <>
      <PageHeader title="Payments" description="Your ride credit, unpaid fees and bKash payments." />
      <RiderPayments />
    </>
  );
}
