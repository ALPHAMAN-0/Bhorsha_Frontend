import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ButtonLink } from '@/components/ui/button';
import { ListSkeleton } from '@/features/ops/list-skeleton';
import { OpsUsers } from '@/features/users/components/ops-users';
import { parseUserFilters } from '@/features/users/filters';
import { usersRead } from '@/features/users/reads';
import { Prefetch } from '@/lib/api/prefetch';
import { fromPage } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Users' };

/** Admin only (proxy.ts and the API). */
export default function OpsUsersPage({ searchParams }: PageProps<'/ops/users'>) {
  return (
    <>
      <PageHeader title="Users" description="Riders, drivers and staff" actions={<ButtonLink href="/ops/users/new">Add staff account</ButtonLink>} />
      <Suspense fallback={<ListSkeleton />}>
        <Prefetch reads={searchParams.then((params) => [usersRead(parseUserFilters(fromPage(params)))])}>
          <OpsUsers />
        </Prefetch>
      </Suspense>
    </>
  );
}
