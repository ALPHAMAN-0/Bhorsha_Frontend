import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsShell } from '@support/components/ops-shell';
import { OpsStrikes } from '@support/features/cases/components/ops-strikes';
import { appealsPreview, strikesPreview, strikePreviewPeople } from '@support/features/cases/preview-strikes';

export const metadata: Metadata = { title: 'Strikes and appeals preview' };

export default function StrikesPreviewPage() {
  return (
    <OpsShell previewOperator>
      <PageHeader title="Strikes and appeals" description="Decide every appeal within 72 hours" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <OpsStrikes previewData={{
          strikes: strikesPreview,
          appeals: appealsPreview,
          people: strikePreviewPeople,
          operatorId: 20,
          roleByUserId: { 7: 'Rider', 8: 'Driver' },
          hoursLeftByAppealId: { 31: 61, 32: 20 },
        }} />
      </Suspense>
    </OpsShell>
  );
}
