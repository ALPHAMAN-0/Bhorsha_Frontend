import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { MyCase } from '@/features/account/components/my-case';

export const metadata: Metadata = { title: 'Your report' };

export default function MyCasePage({ params }: PageProps<'/account/cases/[id]'>) {
  return (
    <>
      <PageHeader title="Your report" back={{ href: '/account/cases', label: 'Your reports' }} />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <CaseById params={params} />
      </Suspense>
    </>
  );
}

async function CaseById({ params }: { params: PageProps<'/account/cases/[id]'>['params'] }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id) || Number(id) < 1) notFound();
  return <MyCase id={Number(id)} />;
}
