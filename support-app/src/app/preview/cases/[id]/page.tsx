import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/feedback';
import { OpsShell } from '@support/components/ops-shell';
import { CaseDetail } from '@support/features/cases/components/case-detail';
import type { CasePreviewData } from '@support/features/cases/components/case-detail';

export const metadata: Metadata = { title: 'Case review preview' };

const preview: CasePreviewData = {
  item: {
    id: 11, type: 'OVERCHARGE', status: 'UNDER_REVIEW', reporter_id: 5, subject_id: 6, ride_id: 21,
    assigned_to: 20, description: 'The app showed Tk 260, but the driver asked for Tk 310 at the end and would not let me out until I paid.',
    amount_claimed_tk: 50, resolution: null, resolved_at: null,
    created_at: '2026-12-28T03:12:00.000Z', updated_at: '2026-12-28T03:52:00.000Z',
  },
  reporterName: 'Tanvir Rahman',
  subjectName: 'Karim Mia',
  noteLines: [
    { by: 'Mahbuba Nasrin', time: '09:30', text: 'Took this case and called Tanvir. Tanvir has a photo of the money given.' },
    { by: 'Mahbuba Nasrin', time: '09:52', text: 'Karim says the extra was for waiting time. The app shows no waiting.' },
  ],
  profile: { trust: '92 of 100', finishedRides: '412', overchargeCases: '2, both dismissed' },
};

export default async function CaseReviewPreviewPage({ params }: PageProps<'/preview/cases/[id]'>) {
  const { id } = await params;
  if (id !== '11' && id !== '12') notFound();
  const data = id === '11' ? preview : {
    ...preview,
    item: { ...preview.item, id: 12, type: 'SAFETY' as const, status: 'OPEN' as const, reporter_id: 8, subject_id: 14, ride_id: 4, assigned_to: null, description: 'The ride left the planned route and the rider sent an SOS alert.', amount_claimed_tk: null, created_at: '2026-12-28T03:44:00.000Z', updated_at: '2026-12-28T03:44:00.000Z' },
    reporterName: 'Nusrat Jahan',
    subjectName: 'Jamal Hossain',
    noteLines: [],
  };
  return <OpsShell previewOperator><Suspense fallback={<Skeleton className="h-96 w-full" />}><CaseDetail id={Number(id)} previewData={data} /></Suspense></OpsShell>;
}
