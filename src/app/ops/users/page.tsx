import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ButtonLink } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { OpsUsers } from '@/features/users/components/ops-users';

export const metadata: Metadata = { title: 'Users' };

/** Admin only (proxy.ts and the API). */
export default function OpsUsersPage() {
  return (
    <>
      <PageHeader title="Users" description="Riders, drivers and staff" actions={<ButtonLink href="/ops/users/new">Add staff account</ButtonLink>} />
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <OpsUsers />
      </Suspense>
    </>
  );
}
