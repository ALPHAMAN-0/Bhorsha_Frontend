import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { SupportWorkspace } from '@support/features/support/components/support-workspace';

export const metadata: Metadata = { title: 'My support cases' };

/** A focused workspace for support officers, isolated from the shared ops case queue. */
export default function SupportPage() {
  return (
    <>
      <PageHeader title="My support cases" description="Review the cases assigned to you and continue working through the queue." />
      <SupportWorkspace />
    </>
  );
}
