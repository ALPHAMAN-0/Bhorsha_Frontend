import type { Metadata } from 'next';
import { ReportProblemPreview } from '@/features/reports/report-problem-preview';

export const metadata: Metadata = { title: 'Report a problem preview' };

export default function ReportProblemPage() {
  return <ReportProblemPreview />;
}
