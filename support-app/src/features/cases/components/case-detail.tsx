'use client';

import { Button } from '@/components/ui/button';
import { ErrorAlert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/feedback';
import { CaseEvidence } from '@/features/cases/components/case-evidence';
import { CaseActions } from '@/features/cases/components/case-actions';
import { CaseFacts } from '@/features/cases/components/case-facts';
import { CaseLog } from '@/features/cases/components/case-log';
import { CaseStrikes } from '@/features/cases/components/case-strikes';
import { useCase } from '@/features/cases/hooks';
import { CLOSED_CASE_STATUSES } from '@/features/cases/types';
import { ApiError } from '@/lib/api/errors';

export function CaseDetail({ id }: { id: number }) {
  const { data: item, error, isPending, refetch } = useCase(id);

  if (isPending) {
    return (
      <div className="space-y-4" aria-busy>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !item) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <div className="space-y-3">
        <ErrorAlert error={error} title={missing ? 'Case not found' : 'Could not load the case'} />
        {!missing && <Button variant="secondary" onClick={() => void refetch()}>Try again</Button>}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CaseFacts item={item} />
      <CaseEvidence caseId={item.id} canAdd={!CLOSED_CASE_STATUSES.includes(item.status)} />
      <CaseActions item={item} />
      <CaseStrikes item={item} />
      <CaseLog id={item.id} />
    </div>
  );
}
