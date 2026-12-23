import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsUser } from '@/features/users/components/ops-user';
import { positiveInt } from '@/lib/query-params';

export const metadata: Metadata = { title: 'User' };

export default function OpsUserPage({ params }: PageProps<'/ops/users/[id]'>) {
  return (
    <>
      <PageHeader title="User" back={{ href: '/ops/users', label: 'All users' }} />
      {/* params are runtime data, so they are read inside Suspense. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <UserById params={params} />
      </Suspense>
    </>
  );
}

async function UserById({ params }: { params: PageProps<'/ops/users/[id]'>['params'] }) {
  const id = positiveInt((await params).id);
  if (!id) notFound();
  return <OpsUser id={id} />;
}
