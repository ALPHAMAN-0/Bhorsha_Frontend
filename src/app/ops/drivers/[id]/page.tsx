import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsDriver } from '@/features/fleet/components/ops-driver';
import { positiveInt } from '@/lib/query-params';

export const metadata: Metadata = { title: 'Driver' };

export default function OpsDriverPage({ params }: PageProps<'/ops/drivers/[id]'>) {
  return (
    <>
      <PageHeader title="Driver" back={{ href: '/ops/drivers', label: 'All drivers' }} />
      {/* params are runtime data, so they are read inside Suspense. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <DriverById params={params} />
      </Suspense>
    </>
  );
}

async function DriverById({ params }: { params: PageProps<'/ops/drivers/[id]'>['params'] }) {
  const id = positiveInt((await params).id);
  if (!id) notFound();
  return <OpsDriver id={id} />;
}
