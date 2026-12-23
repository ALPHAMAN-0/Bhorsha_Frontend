'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRole } from '@/features/identity/use-role';
import { ReasonDialog } from '@/features/ops/reason-dialog';
import { UserRef } from '@/features/ops/user-ref';
import { formatDateTime, formatPoint } from '@/lib/format';
import { useRemoveFloodReport } from '../hooks';
import { REMOVAL_REASON_MAX, type StaffFloodReport } from '../types';

export function FloodRows({ reports, onShow }: { reports: StaffFloodReport[]; onShow: (id: number) => void }) {
  const role = useRole();
  const [removing, setRemoving] = useState<StaffFloodReport | null>(null);
  return (
    <>
      <ul className="divide-y divide-slate-100">
        {reports.map((report) => (
          <li key={report.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm">
            <div className="min-w-0 flex-1 basis-64 space-y-1">
              <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                Report #{report.id} <ReportState report={report} />
              </p>
              <p className="break-words text-slate-700">{report.note ?? 'No note'}</p>
              <p className="text-slate-700">{votes(report)}</p>
              <p className="text-xs leading-5 text-slate-500">
                At {formatPoint(report)}. Reported by <UserRef id={report.reporter_id} /> on {formatDateTime(report.created_at)}, {report.active ? 'live' : 'was live'} until{' '}
                {formatDateTime(report.removed_at ?? report.expires_at)}.
              </p>
              {report.removed_at && (
                <p className="text-xs leading-5 break-words text-slate-500">
                  Removed
                  {report.removed_by && (
                    <>
                      {' '}
                      by <UserRef id={report.removed_by} />
                    </>
                  )}
                  : {report.removal_reason}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => onShow(report.id)}>
                Show on map
              </Button>
              {role === 'ADMIN' && report.active && (
                <Button variant="secondary" size="sm" onClick={() => setRemoving(report)}>
                  Remove
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {removing && <RemoveReport report={removing} onClose={() => setRemoving(null)} />}
    </>
  );
}

function ReportState({ report }: { report: StaffFloodReport }) {
  if (report.removed_at) return <Badge>Removed</Badge>;
  if (!report.active) return <Badge>Ended</Badge>;
  return report.confirmed ? <Badge tone="blue">Confirmed</Badge> : <Badge tone="amber">Not confirmed</Badge>;
}

function votes({ confirms, denials, trusted_reporter }: StaffFloodReport): string {
  const say = (count: number) => `${count} ${count === 1 ? 'person says' : 'people say'}`;
  return `${say(confirms + 1)} there is water, ${say(denials)} there is none.${trusted_reporter ? ' The reporter is a trusted driver.' : ''}`;
}

function RemoveReport({ report, onClose }: { report: StaffFloodReport; onClose: () => void }) {
  const remove = useRemoveFloodReport();
  return (
    <ReasonDialog
      title={`Remove report #${report.id}?`}
      description="For a false report. It leaves the riders' map at once and stays in this list with your reason."
      action="Remove"
      maxLength={REMOVAL_REASON_MAX}
      pending={remove.isPending}
      error={remove.error}
      onClose={onClose}
      onSubmit={(reason) => remove.mutate({ id: report.id, reason }, { onSuccess: onClose })}
    />
  );
}
