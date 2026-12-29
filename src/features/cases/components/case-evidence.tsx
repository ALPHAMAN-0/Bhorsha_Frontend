'use client';

import { Paperclip } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { DownloadButton } from '@/components/ui/download-button';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/field';
import { FilePreview } from '@/components/ui/file-preview';
import { useSession } from '@/features/identity/hooks';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import {
  EVIDENCE_TYPES,
  type EvidenceFile,
  evidenceFileUrl,
  fileProblem,
  formatBytes,
  MAX_CAPTION,
  MAX_EVIDENCE_PER_CASE,
  useAddEvidence,
  useCaseEvidence,
} from '../evidence';

/**
 * The photos and documents of a case, for its reporter and for staff. `canAdd` is true while the
 * case is OPEN or UNDER_REVIEW; after that the API refuses more files.
 */
export function CaseEvidence({ caseId, canAdd }: { caseId: number; canAdd: boolean }) {
  const evidence = useCaseEvidence(caseId);
  const count = evidence.data?.length ?? 0;
  return (
    <Card>
      <CardHeader title="Evidence" description="Photos and documents about this case. Once added, a file cannot be changed or removed." />
      {evidence.isPending ? (
        <CardBody>
          <Skeleton className="h-24 w-full" />
        </CardBody>
      ) : evidence.isError ? (
        <CardBody>
          <ErrorAlert error={evidence.error} title="Could not load the evidence" />
        </CardBody>
      ) : count === 0 ? (
        <EmptyState title="No files yet" description={canAdd ? 'A photo of the receipt, the meter or a message helps.' : 'Nothing was added before the case was closed.'} />
      ) : (
        <CardBody>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {evidence.data.map((file) => (
              <EvidenceItem key={file.id} file={file} />
            ))}
          </ul>
        </CardBody>
      )}
      {canAdd && evidence.isSuccess && (
        <CardBody className="border-t border-slate-100">
          {count < MAX_EVIDENCE_PER_CASE ? (
            <AddEvidence caseId={caseId} left={MAX_EVIDENCE_PER_CASE - count} />
          ) : (
            <Alert tone="info">This case has {MAX_EVIDENCE_PER_CASE} files, the most a case can hold.</Alert>
          )}
        </CardBody>
      )}
    </Card>
  );
}

function EvidenceItem({ file }: { file: EvidenceFile }) {
  const { data: me } = useSession();
  const [large, setLarge] = useState(false);
  const url = evidenceFileUrl(file.case_id, file.id);
  const staff = me?.role === 'ADMIN' || me?.role === 'SUPPORT';
  const by = file.uploaded_by === me?.id ? 'you' : staff ? `user #${file.uploaded_by}` : 'Bhorsha Ride support';
  const name = file.caption ?? file.file_name;

  return (
    <li className={cn('flex flex-col overflow-hidden rounded-xl border border-slate-200', large && 'col-span-full')}>
      <FilePreview url={url} name={name} contentType={file.content_type} large={large} onToggle={() => setLarge((value) => !value)} />
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="min-w-0 flex-1 text-sm">
          <p className="break-words text-slate-900">{name}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Added by {by}, {formatDateTime(file.created_at)} · {formatBytes(file.size_bytes)}
          </p>
        </div>
        <DownloadButton url={url} fileName={file.file_name} />
      </div>
    </li>
  );
}

function AddEvidence({ caseId, left }: { caseId: number; left: number }) {
  const add = useAddEvidence(caseId);
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const problem = file ? fileProblem(file) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!file || problem) return;
    add.mutate({ file, caption }, { onSuccess: () => { setFile(null); setCaption(''); } });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-1.5">
        <label
          className={cn(
            'flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 py-4 text-sm font-medium text-slate-700 hover:bg-slate-50',
            'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700',
          )}
        >
          <Paperclip className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 truncate">{file ? `${file.name} (${formatBytes(file.size)})` : 'Choose a photo or PDF'}</span>
          <input
            type="file"
            className="sr-only"
            accept={EVIDENCE_TYPES.join(',')}
            disabled={add.isPending}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              add.reset();
              // Choosing the same file again must count as a change.
              event.target.value = '';
            }}
          />
        </label>
        <p className={cn('text-xs', problem ? 'text-rose-600' : 'text-slate-500')}>
          {problem ?? `JPEG, PNG or PDF up to 2 MB; a larger photo is made smaller for you. ${left} more ${left === 1 ? 'file fits' : 'files fit'} this case.`}
        </p>
      </div>
      {file && !problem && (
        <Field label="What does it show? (optional)">
          <Input value={caption} maxLength={MAX_CAPTION} disabled={add.isPending} onChange={(event) => setCaption(event.target.value)} />
        </Field>
      )}
      <ErrorAlert error={add.error} title="The file was not added" />
      {add.isSuccess && !file && <Alert tone="success">Added.</Alert>}
      {file && !problem && (
        <Button type="submit" loading={add.isPending}>
          Add to the case
        </Button>
      )}
    </form>
  );
}
