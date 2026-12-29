import type { Metadata } from 'next';
import { ReportFlood } from '@/features/rider/components/report-flood';

export const metadata: Metadata = { title: 'Deep water' };

export default function ReportFloodPage() {
  return <ReportFlood />;
}
