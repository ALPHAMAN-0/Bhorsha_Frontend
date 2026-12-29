import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ReportProblemPreview } from '@/features/account/components/report-problem-form';

export const metadata: Metadata = { title: 'Report a problem preview' };

/** Only in development: online, nobody should meet a page about a made-up ride. */
export default function ReportProblemPreviewPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <ReportProblemPreview />;
}
