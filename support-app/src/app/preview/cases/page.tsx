import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsShell } from '@support/components/ops-shell';
import { CaseQueue } from '@support/features/cases/components/case-queue';
import type { SupportCase } from '@support/features/cases/types';

export const metadata: Metadata = { title: 'Cases preview' };

const people: Record<number, string> = {
  3: 'Nusrat Jahan', 4: 'Jamal Hossain', 5: 'Tanvir Rahman', 6: 'Karim Mia',
  7: 'Sadia Afrin', 8: 'Abul Kalam', 9: 'Rumana Akter', 10: 'Imran Hossain',
  11: 'Rafiq Ahmed', 20: 'Mahbuba Nasrin', 21: 'Mahmud Hasan',
};

function sampleCase(id: number, type: SupportCase['type'], reporter: number, subject: number, description: string, assigned: number | null): SupportCase {
  return {
    id, type, status: 'OPEN', reporter_id: reporter, subject_id: subject, ride_id: id + 20,
    assigned_to: assigned, description, amount_claimed_tk: null, resolution: null,
    resolved_at: null, created_at: new Date(Date.now() - id * 60_000).toISOString(), updated_at: new Date().toISOString(),
  };
}

const cases: SupportCase[] = [
  sampleCase(12, 'SAFETY', 3, 4, 'Left the planned route', null),
  sampleCase(11, 'OVERCHARGE', 5, 6, 'Asked for Tk 50 extra', 20),
  sampleCase(10, 'OVERCHARGE', 7, 8, 'Would not give change', null),
  sampleCase(8, 'CONDUCT', 9, 10, 'Co-rider was rude', 21),
  sampleCase(7, 'OTHER', 10, 11, 'Left a phone on the bike', 20),
  sampleCase(6, 'CONDUCT', 4, 5, 'Kept the car waiting', null),
  ...[5, 4, 3].map((id) => ({ ...sampleCase(id, 'SAFETY', 3, 4, 'Sample case under review', 20), status: 'UNDER_REVIEW' as const })),
  { ...sampleCase(2, 'CONDUCT', 9, 10, 'Sample upheld case', 21), status: 'UPHELD' },
  { ...sampleCase(1, 'OVERCHARGE', 5, 6, 'Sample dismissed case', 20), status: 'DISMISSED' },
];

export default function CasesPreviewPage() {
  return (
    <OpsShell previewOperator>
      <PageHeader title="Cases" description="Oldest safety cases come first" />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <CaseQueue previewData={{ cases, people }} />
      </Suspense>
    </OpsShell>
  );
}
