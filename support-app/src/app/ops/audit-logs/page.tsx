import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { AuditLogs } from '@support/features/audit/components/audit-logs';

export const metadata: Metadata = { title: 'Audit log' };

export default function OpsAuditLogsPage() {
  return (
    <>
      <PageHeader title="Audit log" description="Every important change, and who made it. Nobody can edit this list." />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <AuditLogs />
      </Suspense>
    </>
  );
}
