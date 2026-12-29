import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { OpsUser, UserSkeleton } from '@/features/users/components/ops-user';
import { positiveInt } from '@/lib/query-params';

export const metadata: Metadata = { title: 'User' };

/** Admin only (proxy.ts and the API). */
export default function OpsUserPage({ params }: PageProps<'/ops/users/[id]'>) {
  return (
    // params are runtime data, so they are read inside Suspense.
    <Suspense fallback={<UserSkeleton />}>
      <UserById params={params} />
    </Suspense>
  );
}

async function UserById({ params }: { params: PageProps<'/ops/users/[id]'>['params'] }) {
  const id = positiveInt((await params).id);
  if (!id) notFound();
  return <OpsUser id={id} />;
}
