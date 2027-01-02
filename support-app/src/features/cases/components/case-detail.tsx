'use client';

import { useCase } from '@/features/cases/hooks';
import type { SupportCase } from '@/features/cases/types';
import { useSession, useUser } from '@/features/identity/hooks';
import { ApiError } from '@/lib/api/errors';
import { humanize } from '@/lib/format';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { CaseDecision } from './case-decision';
import { CaseEvidence } from './case-evidence';
import { CaseLog } from './case-log';
import { CaseNotes } from './case-notes';
import { CaseReport } from './case-report';
import { CaseStrikes } from './case-strikes';
import { SubjectHistory } from './subject-history';

export type CasePreviewData = {
  item: SupportCase;
  reporterName: string;
  subjectName: string;
  noteLines: Array<{ by: string; time: string; text: string }>;
  profile: { trust: string; finishedRides: string; overchargeCases: string };
};

export function CaseDetail({ id, previewData }: { id: number; previewData?: CasePreviewData }) {
  const query = useCase(id, !previewData);
  const item = previewData?.item ?? query.data;
  const { data: me } = useSession(!previewData);
  // GET /users/{id} is Admin-only. Support Officers get the case but not the
  // personal user record, so keep the stable User # fallback for that role.
  const canReadUsers = !previewData && me?.role === 'ADMIN';
  const reporterQuery = useUser(item?.reporter_id ?? 0, !!item && canReadUsers);
  const subjectQuery = useUser(item?.subject_id ?? 0, !!item?.subject_id && canReadUsers);

  if (!previewData && query.isPending) return <DetailLoading />;
  if (!item) {
    const missing = query.error instanceof ApiError && query.error.status === 404;
    return <div className="space-y-3"><ErrorAlert error={query.error} title={missing ? 'Case not found' : 'Could not load this case'} />{!missing && <Button variant="secondary" onClick={() => void query.refetch()}>Try again</Button>}</div>;
  }

  const reporterName = previewData?.reporterName ?? reporterQuery.data?.fullName ?? `User #${item.reporter_id}`;
  const subjectName = previewData?.subjectName ?? subjectQuery.data?.fullName ?? (item.subject_id ? `User #${item.subject_id}` : 'No person named');
  const shortDescription = item.description.split(/[.!?]/, 1)[0]?.trim() || humanize(item.type);
  const displayTitle = item.type === 'OVERCHARGE' ? 'asked for extra money' : shortDescription.toLowerCase();

  return (
    <>
      <header className="mb-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <h1 className="text-[21px] font-semibold leading-7 tracking-tight text-slate-900">Case {item.id}: {displayTitle}</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800"><span className="size-1.5 rounded-full bg-amber-600" />{humanize(item.status)}</span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">Reported by {reporterName} {previewData ? 'today at 09:12' : `on ${new Date(item.created_at).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}`}</p>
      </header>
      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.95fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <CaseReport item={item} reporterName={reporterName} subjectName={subjectName} preview={!!previewData} />
          <CaseNotes initialNotes={previewData?.noteLines ?? []} preview={!!previewData} className="flex-1" />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <CaseDecision item={item} preview={!!previewData} />
          <SubjectHistory item={item} subjectName={subjectName} profile={previewData?.profile} preview={!!previewData} />
        </div>
      </div>
      {!previewData && <details className="mt-4 rounded-xl border border-slate-200 bg-white shadow-xs">
        <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-slate-800">Evidence, strikes and activity log</summary>
        <div className="space-y-4 border-t border-slate-100 p-4">
          <CaseEvidence caseId={item.id} canAdd={!['UPHELD', 'DISMISSED', 'WITHDRAWN'].includes(item.status)} />
          <CaseStrikes item={item} />
          <CaseLog id={item.id} />
        </div>
      </details>}
    </>
  );
}

function DetailLoading() {
  return <div className="space-y-4" aria-busy><Skeleton className="h-12 w-2/3" /><div className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.95fr)]"><Skeleton className="h-80 w-full" /><Skeleton className="h-80 w-full" /></div></div>;
}
