import type { Metadata } from 'next';
import { ReportProblemPreview } from '@/features/account/components/report-problem-form';

export const metadata: Metadata = { title: 'Report a problem preview' };

export default function ReportProblemPreviewPage() {
  return <ReportProblemPreview />;
}
