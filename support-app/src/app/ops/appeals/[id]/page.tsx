import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppealDetail } from '@support/features/cases/components/appeal-detail';

export const metadata: Metadata = { title: 'Appeal review' };

export default async function AppealDetailPage({ params }: PageProps<'/ops/appeals/[id]'>) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  return <AppealDetail id={id} />;
}
