import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/ui/feedback';
import { ReportProblemForm } from '@/features/reports/report-problem-form';

export const metadata: Metadata = { title: 'Report a problem' };

export default function ReportProblemPage({ searchParams }: PageProps<'/report-problem'>) {
  return <Suspense fallback={<PageSkeleton />}><ReportProblemRoute searchParams={searchParams} /></Suspense>;
}

async function ReportProblemRoute({ searchParams }: { searchParams: PageProps<'/report-problem'>['searchParams'] }) {
  const { ride } = await searchParams;
  const rideId = typeof ride === 'string' && /^\d+$/.test(ride) ? Number(ride) : undefined;
  const safeRideId = rideId && Number.isSafeInteger(rideId) && rideId > 0 ? rideId : undefined;
  return <ReportProblemForm key={safeRideId ?? 'no-ride'} initialRideId={safeRideId} />;
}
