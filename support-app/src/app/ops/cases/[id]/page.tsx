import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { CaseDetail } from '@support/features/cases/components/case-detail';

export const metadata: Metadata = { title: 'Case' };

export default function OpsCasePage({ params }: PageProps<'/ops/cases/[id]'>) {
  return (
    <>
      <PageHeader title="Case" back={{ href: '/ops/cases', label: 'Case queue' }} />
      {/* params are runtime data, so they are read inside Suspense. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <CaseById params={params} />
      </Suspense>
    </>
  );
}

async function CaseById({ params }: { params: PageProps<'/ops/cases/[id]'>['params'] }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id) || Number(id) < 1) notFound();
  return <CaseDetail id={Number(id)} />;
}
