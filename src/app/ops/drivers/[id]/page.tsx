import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { DriverSkeleton, OpsDriver } from '@/features/fleet/components/ops-driver';
import { driverRead, papersRead } from '@/features/fleet/reads';
import { Prefetch } from '@/lib/api/prefetch';
import { positiveInt } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Review a driver' };

/** Admin only (proxy.ts and the API). */
export default function OpsDriverPage({ params }: PageProps<'/ops/drivers/[id]'>) {
  return (
    // params are runtime data, so they are read inside Suspense.
    <Suspense fallback={<DriverSkeleton />}>
      <DriverById params={params} />
    </Suspense>
  );
}

async function DriverById({ params }: { params: PageProps<'/ops/drivers/[id]'>['params'] }) {
  const id = positiveInt((await params).id);
  if (!id) notFound();
  return (
    <Prefetch reads={[driverRead(id), papersRead(id)]}>
      <OpsDriver id={id} />
    </Prefetch>
  );
}
