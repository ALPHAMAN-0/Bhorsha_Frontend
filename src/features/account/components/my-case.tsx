'use client';

import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/feedback';
import { CaseEvidence } from '@/features/cases/components/case-evidence';
import { useCase } from '@/features/cases/hooks';
import { CLOSED_CASE_STATUSES } from '@/features/cases/types';
import { formatDateTime, formatTk } from '@/lib/format';
import { useWithdrawCase } from '../hooks';
import { CASE_TYPE_TEXT, REPORT_STATUS } from '../types';

/** One of my reports: where it stands, what was decided, and its photos. */
export function MyCase({ id }: { id: number }) {
  const query = useCase(id);
  const withdraw = useWithdrawCase(id);
  const [confirming, setConfirming] = useState(false);
  if (query.isError) return <ErrorAlert error={query.error} title="This report did not load" />;
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  const report = query.data;
  const status = REPORT_STATUS[report.status];
  const isOpen = !CLOSED_CASE_STATUSES.includes(report.status);

  return (
    <div className="max-w-3xl space-y-6">
      <Card>
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              {CASE_TYPE_TEXT[report.type]}
              <Badge tone={status.tone}>{status.label}</Badge>
            </span>
          }
          description={status.text}
          actions={
            isOpen && (
              <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
                Withdraw
              </Button>
            )
          }
        />
        <CardBody className="space-y-5">
          <p className="text-sm leading-relaxed break-words whitespace-pre-wrap text-slate-900">{report.description}</p>
          {report.resolution && (
            <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-900">
              <p className="text-xs font-medium text-slate-500">Our answer, {formatDateTime(report.resolved_at)}</p>
              <p className="mt-1 leading-relaxed break-words whitespace-pre-wrap">{report.resolution}</p>
            </div>
          )}
          <DetailList
            items={[
              { label: 'Sent', value: formatDateTime(report.created_at) },
              { label: 'Ride', value: report.ride_id ? `#${report.ride_id}` : 'Not about a ride' },
              ...(report.amount_claimed_tk !== null
                ? [{ label: 'Charged too much', value: formatTk(Number(report.amount_claimed_tk)) }]
                : []),
            ]}
          />
        </CardBody>
      </Card>
      <CaseEvidence caseId={id} canAdd={isOpen} />
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Withdraw this report?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
            <Button variant="danger" loading={withdraw.isPending} onClick={() => withdraw.mutate(undefined, { onSuccess: () => setConfirming(false) })}>
              Withdraw
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">We stop looking into it. You can send a new report later.</p>
        <ErrorAlert error={withdraw.error} title="The report was not withdrawn" />
      </Dialog>
    </div>
  );
}
