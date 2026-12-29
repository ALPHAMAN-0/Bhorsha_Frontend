'use client';

import { CircleSlash2, FileText } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { DownloadButton } from '@/components/ui/download-button';
import { FilePreview } from '@/components/ui/file-preview';
import { ListState } from '@/features/ops/list';
import { ReasonDialog } from '@/features/ops/reason-dialog';
import { useRead } from '@/lib/api/use-read';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import {
  DOCUMENT_LABEL,
  documentFileUrl,
  type DriverDocument,
  type DriverDocuments,
  groupPapers,
  type PaperCopies,
  useReviewDocument,
  vehicleName,
} from '../documents';
import { papersRead } from '../reads';

const PAPER_STATUS: Record<PaperCopies['status'], { label: string; tone: Tone }> = {
  PENDING: { label: 'Check this', tone: 'amber' },
  APPROVED: { label: 'Looks right', tone: 'green' },
  REJECTED: { label: 'New photo asked', tone: 'red' },
  MISSING: { label: 'Not sent yet', tone: 'gray' },
  SUPERSEDED: { label: 'Replaced', tone: 'gray' },
};

const keyOf = (paper: PaperCopies) => `${paper.type}-${paper.vehicle_id}`;
/** A new copy comes before the approved one that it would replace. */
const copyOf = (paper: PaperCopies) => paper.waiting ?? paper.current;
const statusOf = (paper: PaperCopies) => PAPER_STATUS[paper.waiting ? 'PENDING' : paper.status];

/** The papers a driver must have: one tile each, and the chosen one large, with the decision on it. */
export function DriverPapers({ driverId }: { driverId: number }) {
  const papers = useRead(papersRead(driverId));
  return (
    <Card>
      <CardHeader title="Papers" />
      <ListState query={papers} what="the papers" isEmpty={() => false} empty={null}>
        {(data) => <Papers data={data} />}
      </ListState>
    </Card>
  );
}

function Papers({ data }: { data: DriverDocuments }) {
  const { papers, older } = groupPapers(data);
  const [chosen, setChosen] = useState<string | null>(null);
  // Until a tile is pressed: the first paper that waits for a check. So the next one opens by itself.
  const open = papers.find((paper) => keyOf(paper) === chosen) ?? papers.find((paper) => copyOf(paper)?.status === 'PENDING') ?? papers[0];
  const nameOf = (id: number | null) => (id ? vehicleName(data.vehicles, id) : null);

  return (
    <CardBody>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {papers.map((paper) => (
          <li key={keyOf(paper)}>
            <Tile paper={paper} vehicle={nameOf(paper.vehicle_id)} chosen={paper === open} onChoose={() => setChosen(keyOf(paper))} />
          </li>
        ))}
      </ul>

      {open && (
        <div className="mt-6 border-t border-line pt-5">
          <h3 className="text-card font-semibold text-ink">{DOCUMENT_LABEL[open.type]}</h3>
          <Decision key={copyOf(open)?.id ?? keyOf(open)} paper={open} vehicle={nameOf(open.vehicle_id)} onDecided={() => setChosen(null)} />
        </div>
      )}

      {older.length > 0 && (
        <details className="mt-6 border-t border-line pt-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink">Older uploads ({older.length})</summary>
          <ul className="mt-3 space-y-3">
            {older.map((document) => (
              <Older key={document.id} document={document} vehicle={nameOf(document.vehicle_id)} />
            ))}
          </ul>
        </details>
      )}
    </CardBody>
  );
}

function Tile({ paper, vehicle, chosen, onChoose }: { paper: PaperCopies; vehicle: string | null; chosen: boolean; onChoose: () => void }) {
  const document = copyOf(paper);
  const { label, tone } = statusOf(paper);
  const Icon = document ? FileText : CircleSlash2;
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onChoose}
      className={cn(
        'flex h-full w-full flex-col rounded-xl border-[1.5px] p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        chosen ? 'border-focus' : 'border-edge hover:bg-subtle',
      )}
    >
      <span className="relative grid h-28 w-full shrink-0 place-items-center overflow-hidden rounded-lg bg-subtle text-faint">
        {document?.content_type.startsWith('image/') ? (
          // It needs the login, so it must not go through the image optimizer.
          <Image src={documentFileUrl(document.id)} alt="" fill unoptimized loading="eager" className="object-cover" />
        ) : (
          <Icon className="size-8" aria-hidden />
        )}
      </span>
      <span className="block px-1.5 pt-2.5 pb-1.5">
        <span className="block text-sm font-semibold text-ink">{DOCUMENT_LABEL[paper.type]}</span>
        {vehicle && <span className="block text-xs text-muted">{vehicle}</span>}
        <Badge tone={tone} className="mt-2">
          {label}
        </Badge>
      </span>
    </button>
  );
}

function Decision({ paper, vehicle, onDecided }: { paper: PaperCopies; vehicle: string | null; onDecided: () => void }) {
  const review = useReviewDocument();
  const [asking, setAsking] = useState(false);
  const [large, setLarge] = useState(false);
  const document = copyOf(paper);
  if (!document) return <p className="mt-2 text-body text-muted">The driver has not sent this paper yet.</p>;

  const url = documentFileUrl(document.id);
  return (
    <div className={cn('mt-3 grid gap-6', !large && 'md:grid-cols-2')}>
      <div className="overflow-hidden rounded-xl border border-line">
        <FilePreview url={url} name={DOCUMENT_LABEL[document.type]} contentType={document.content_type} large={large} onToggle={() => setLarge((value) => !value)} />
      </div>
      <div className="space-y-4">
        <DetailList
          items={[
            ...(vehicle ? [{ label: 'Vehicle', value: vehicle }] : []),
            { label: 'Sent', value: formatDateTime(document.uploaded_at) },
            { label: 'File', value: document.file_name },
          ]}
        />
        {document.review_note && <p className="text-note text-danger">You asked for a new photo: {document.review_note}</p>}
        {paper.waiting && paper.current && <p className="text-note text-muted">This is a new copy. The one from before counts until you accept this.</p>}
        {document.status === 'PENDING' && (
          <div className="grid gap-3">
            <Button
              variant="soft"
              loading={review.isPending && !asking}
              onClick={() => review.mutate({ id: document.id, decision: 'APPROVED' }, { onSuccess: onDecided })}
            >
              This paper is right
            </Button>
            <Button
              variant="secondary"
              disabled={review.isPending}
              onClick={() => {
                review.reset();
                setAsking(true);
              }}
            >
              Ask for a new photo
            </Button>
          </div>
        )}
        {!asking && <ErrorAlert error={review.error} title="Not saved" />}
        <DownloadButton url={url} fileName={document.file_name} />
      </div>
      {asking && (
        <ReasonDialog
          title={`Ask for a new ${DOCUMENT_LABEL[document.type]}?`}
          hint="The driver sees this and can send a new copy."
          label="What is wrong with it?"
          maxLength={300}
          action="Ask for a new photo"
          pending={review.isPending}
          error={review.error}
          onClose={() => setAsking(false)}
          onSubmit={(note) => review.mutate({ id: document.id, decision: 'REJECTED', note }, { onSuccess: onDecided })}
        />
      )}
    </div>
  );
}

function Older({ document, vehicle }: { document: DriverDocument; vehicle: string | null }) {
  const { label, tone } = PAPER_STATUS[document.status];
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink">
      <span className="min-w-0">
        {DOCUMENT_LABEL[document.type]}
        {vehicle && `, ${vehicle}`} <Badge tone={tone}>{label}</Badge>
        <span className="block text-note text-muted">
          sent {formatDateTime(document.uploaded_at)}
          {document.review_note && `: ${document.review_note}`}
        </span>
      </span>
      <DownloadButton url={documentFileUrl(document.id)} fileName={document.file_name} />
    </li>
  );
}
