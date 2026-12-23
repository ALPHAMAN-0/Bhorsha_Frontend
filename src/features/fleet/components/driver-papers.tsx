'use client';

import { type ReactNode, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { DownloadButton } from '@/components/ui/download-button';
import { FilePreview } from '@/components/ui/file-preview';
import { ListState } from '@/features/ops/list';
import { ReasonDialog } from '@/features/ops/reason-dialog';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import {
  DOCUMENT_LABEL,
  documentFileUrl,
  type DriverDocument,
  groupPapers,
  type PaperCopies,
  useDriverDocuments,
  useReviewDocument,
  vehicleName,
} from '../documents';

/** Every paper a driver must have, with the copies to look at and decide on. */
export function DriverPapers({ driverId }: { driverId: number }) {
  const papers = useDriverDocuments(driverId);
  return (
    <Card>
      <CardHeader title="Papers" description="The licence, the National ID and three papers for each vehicle." />
      <ListState query={papers} what="the papers" isEmpty={() => false} empty={null}>
        {(data) => {
          const { papers: required, older } = groupPapers(data);
          return (
            <>
              <ul className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                {required.map((paper) => (
                  <Paper key={`${paper.type}-${paper.vehicle_id}`} paper={paper} vehicle={paper.vehicle_id ? vehicleName(data.vehicles, paper.vehicle_id) : null} />
                ))}
              </ul>
              {older.length > 0 && (
                <CardBody className="border-t border-slate-100">
                  <details>
                    <summary className="cursor-pointer text-sm font-medium text-slate-700">Older uploads ({older.length})</summary>
                    <ul className="mt-3 space-y-3">
                      {older.map((document) => (
                        <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="min-w-0">
                            {DOCUMENT_LABEL[document.type]}
                            {document.vehicle_id && `, ${vehicleName(data.vehicles, document.vehicle_id)}`} <DocumentStatusBadge status={document.status} />
                            <span className="block text-xs text-slate-500">
                              uploaded {formatDateTime(document.uploaded_at)}
                              {document.review_note && `: ${document.review_note}`}
                            </span>
                          </span>
                          <DownloadButton url={documentFileUrl(document.id)} fileName={document.file_name} />
                        </li>
                      ))}
                    </ul>
                  </details>
                </CardBody>
              )}
            </>
          );
        }}
      </ListState>
    </Card>
  );
}

function DocumentStatusBadge({ status }: { status: PaperCopies['status'] }) {
  if (status === 'APPROVED') return <StatusBadge status={status} tone="green" />;
  if (status === 'SUPERSEDED') return <StatusBadge status={status} label="Replaced" />;
  if (status === 'PENDING') return <StatusBadge status={status} label="To review" />;
  return <StatusBadge status={status} />;
}

function Paper({ paper, vehicle }: { paper: PaperCopies; vehicle: string | null }) {
  const [large, setLarge] = useState(false);
  const toggle = () => setLarge((value) => !value);
  return (
    <li className={cn('flex flex-col overflow-hidden rounded-xl border border-slate-200', large && 'col-span-full')}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <h3 className="text-sm font-medium text-slate-900">
          {DOCUMENT_LABEL[paper.type]}
          {vehicle && <span className="block text-xs font-normal text-slate-500">{vehicle}</span>}
        </h3>
        <DocumentStatusBadge status={paper.status} />
      </div>
      {paper.waiting && (
        <Copy document={paper.waiting} large={large} onToggle={toggle}>
          <p className="text-xs font-medium text-amber-800">A new copy to review. The approved one counts until you approve this.</p>
        </Copy>
      )}
      {paper.current ? (
        <Copy document={paper.current} large={large} onToggle={toggle} />
      ) : (
        <p className="grid flex-1 place-items-center border-t border-slate-100 bg-slate-50 px-3 py-10 text-xs text-slate-500">Not uploaded yet</p>
      )}
    </li>
  );
}

function Copy({ document, large, onToggle, children }: { document: DriverDocument; large: boolean; onToggle: () => void; children?: ReactNode }) {
  const review = useReviewDocument();
  const [rejecting, setRejecting] = useState(false);
  const url = documentFileUrl(document.id);
  return (
    <div className="border-t border-slate-100">
      <FilePreview url={url} name={DOCUMENT_LABEL[document.type]} contentType={document.content_type} large={large} onToggle={onToggle} />
      <div className="space-y-2 p-3">
        {children}
        <p className="text-xs break-words text-slate-500">
          {document.file_name}, uploaded {formatDateTime(document.uploaded_at)}
        </p>
        {document.review_note && <p className="text-xs text-rose-700">{document.review_note}</p>}
        <div className="flex flex-wrap items-start gap-2">
          {document.status === 'PENDING' && (
            <>
              <Button size="sm" loading={review.isPending && !rejecting} onClick={() => review.mutate({ id: document.id, decision: 'APPROVED' })}>
                Approve
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={review.isPending}
                onClick={() => {
                  review.reset();
                  setRejecting(true);
                }}
              >
                Reject
              </Button>
            </>
          )}
          <DownloadButton url={url} fileName={document.file_name} />
        </div>
        {!rejecting && <ErrorAlert error={review.error} title="Not saved" />}
      </div>
      {rejecting && (
        <ReasonDialog
          title={`Reject the ${DOCUMENT_LABEL[document.type]}?`}
          hint="The driver sees this and can upload a new copy."
          label="What is wrong with it?"
          maxLength={300}
          action="Reject"
          pending={review.isPending}
          error={review.error}
          onClose={() => setRejecting(false)}
          onSubmit={(note) => review.mutate({ id: document.id, decision: 'REJECTED', note }, { onSuccess: () => setRejecting(false) })}
        />
      )}
    </div>
  );
}
