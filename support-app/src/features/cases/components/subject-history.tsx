'use client';

import { Info } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';
import { useStrikesOfUser } from '@/features/cases/hooks';
import type { SupportCase } from '@/features/cases/types';

export function SubjectHistory({ item, subjectName, profile, preview = false }: { item: SupportCase; subjectName: string; profile?: { trust: string; finishedRides: string; overchargeCases: string }; preview?: boolean }) {
  const query = useStrikesOfUser(preview ? null : item.subject_id);
  const active = (query.data ?? []).filter((strike) => strike.status === 'ACTIVE').length;

  return (
    <Card className="overflow-hidden rounded-[15px] border-slate-200 shadow-[0_2px_8px_rgba(15,23,42,0.05)]">
      <CardBody className="space-y-3 px-4 py-3.5">
        <h2 className="mb-1 text-[15px] font-medium text-slate-900">{subjectName} so far</h2>
      {preview ? <>
        <Metric label="Trust score" value={profile?.trust ?? '—'} />
        <Metric label="Finished rides" value={profile?.finishedRides ?? '—'} />
        <Metric label="Active strikes" value="0 of 3" />
        <Metric label="Overcharge cases" value={profile?.overchargeCases ?? '—'} />
        <div className="mt-4 flex gap-3 rounded-lg bg-blue-50 p-3 text-blue-800"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /><div><p className="text-xs font-medium">3 active strikes pause a driver</p><p className="mt-0.5 text-xs text-slate-600">The pause lasts for 7 days.</p></div></div>
      </> : query.isPending ? <Skeleton className="h-24 w-full" /> : <>
        <Metric label="Active strikes" value={`${active} of 3`} />
        <Metric label="Recorded strikes" value={String(query.data?.length ?? 0)} />
        <div className="mt-4 flex gap-3 rounded-lg bg-blue-50 p-3 text-blue-800"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /><div><p className="text-xs font-medium">Three active strikes pause a driver</p><p className="mt-0.5 text-xs text-slate-600">Trust score and ride totals are not available from the support API.</p></div></div>
      </>}
      </CardBody>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-3 text-xs"><span className="text-slate-500">{label}</span><span className="text-right text-sm font-medium text-slate-900">{value}</span></div>;
}
