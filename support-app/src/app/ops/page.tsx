import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { SupportDashboard } from '@/features/support/components/support-dashboard';

export const metadata: Metadata = { title: 'Support dashboard' };

export default function OpsHomePage() {
  return <>
    <PageHeader title="Support dashboard" description="Live case workload and safety review activity." />
    <SupportDashboard />
  </>;
}
