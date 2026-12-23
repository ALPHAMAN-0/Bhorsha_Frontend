'use client';

import { Waves } from 'lucide-react';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/field';
import { formatRelative } from '@/lib/format';
import type { LatLng } from '@/lib/geo';
import { useNearbyFloods, useReportFlood, useVoteOnFlood } from '../hooks';
import { FLOOD_NOTE_MAX, type FloodReport } from '../types';

/** Deep water near a point: what people reported, a vote for those who are there, and a new report. */
export function FloodWatch({ near }: { near: LatLng | null | undefined }) {
  const floods = useNearbyFloods(near);
  const [reporting, setReporting] = useState(false);
  const reports = floods.data ?? [];

  return (
    <section aria-label="Deep water near you" className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-slate-700">
          <Waves className="size-4 shrink-0 text-sky-700" aria-hidden />
          {reports.length === 0 ? 'No deep water reported near you' : <span className="font-semibold text-slate-900">Deep water near you</span>}
        </p>
        <Button variant="secondary" size="sm" onClick={() => setReporting(true)}>
          Report deep water
        </Button>
      </div>
      {reports.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
          {reports.map((report) => (
            <FloodRow key={report.id} report={report} />
          ))}
        </ul>
      )}
      {reporting && <ReportDialog onClose={() => setReporting(false)} />}
    </section>
  );
}

function FloodRow({ report }: { report: FloodReport }) {
  const vote = useVoteOnFlood();
  const canVote = report.voting_open && !report.mine && report.my_vote === null;
  return (
    <li className="space-y-2 py-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium text-slate-900">{report.note ?? 'Deep water'}</p>
          <p className="text-xs text-slate-500">
            {report.distance_m !== null && `${Math.round(report.distance_m)} m away · `}
            {formatRelative(report.created_at)}
          </p>
        </div>
        {report.confirmed ? (
          <Badge tone="blue">Confirmed</Badge>
        ) : (
          <Badge tone="gray">
            {Math.max(0, report.confirmations)} of {report.confirmations_needed} confirmed
          </Badge>
        )}
      </div>
      {canVote && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" disabled={vote.isPending} onClick={() => vote.mutate({ id: report.id, vote: 'CONFIRM' })}>
            Still there
          </Button>
          <Button variant="ghost" size="sm" disabled={vote.isPending} onClick={() => vote.mutate({ id: report.id, vote: 'DENY' })}>
            It&apos;s gone
          </Button>
          <span className="text-xs text-slate-500">Only from the spot itself</span>
        </div>
      )}
      {report.my_vote && <p className="text-xs text-slate-500">You said: {report.my_vote === 'CONFIRM' ? 'still there' : "it's gone"}</p>}
      <ErrorAlert error={vote.error} title="Your answer was not counted" />
    </li>
  );
}

function ReportDialog({ onClose }: { onClose: () => void }) {
  const report = useReportFlood();
  const [note, setNote] = useState('');
  return (
    <Dialog
      open
      onClose={onClose}
      title="Report deep water here"
      footer={
        report.isSuccess ? (
          <Button onClick={onClose}>Close</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button loading={report.isPending} onClick={() => report.mutate(note)}>
              Send my location
            </Button>
          </>
        )
      }
    >
      {report.isSuccess ? (
        <Alert tone="success" title="Thank you">
          Riders and drivers nearby see it now. When more people confirm it, bikes are not sent that way.
        </Alert>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            Do this while you are at the water: we use your location as the spot. The report ends by itself after 3 hours.
          </p>
          <Field label="Where exactly? (optional)">
            <Input maxLength={FLOOD_NOTE_MAX} placeholder="Under the flyover" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <ErrorAlert error={report.error} title="The report was not sent" />
        </>
      )}
    </Dialog>
  );
}
