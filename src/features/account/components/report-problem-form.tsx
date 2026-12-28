'use client';

import { ArrowLeft, CarFront, CheckCircle2, Paperclip, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/field';
import { api } from '@/lib/api/client';
import { formatDateTime, formatTk } from '@/lib/format';
import { useMyRides } from '@/features/trips/hooks';
import { driverName, type RideView } from '@/features/trips/types';
import { EVIDENCE_TYPES, fileProblem, fitPhoto, formatBytes, MAX_EVIDENCE_PER_CASE } from '@/features/cases/evidence';
import { useSession } from '@/features/identity/hooks';
import { useReportProblem } from '../hooks';
import { TEXT_MAX, type ReportInput } from '../types';

const REASONS = [
  { label: 'Unsafe driving', type: 'SAFETY' },
  { label: 'Asked for extra money', type: 'OVERCHARGE' },
  { label: 'Rude behaviour', type: 'CONDUCT' },
  { label: 'Lost something in the car', type: 'OTHER' },
  { label: 'Something else', type: 'OTHER' },
] as const;

type Reason = (typeof REASONS)[number]['label'];
type RideSummary = { id: number; origin: string; destination: string; driver: string; fare: number | null; date: string };

export function ReportProblemForm({ rideId: initialRideId }: { rideId?: number }) {
  const router = useRouter();
  const { data: user } = useSession();
  const ridesQuery = useMyRides(1, 20, false);
  const rides = ridesQuery.data?.items ?? [];
  const report = useReportProblem();
  const [rideId, setRideId] = useState(initialRideId ? String(initialRideId) : '');
  const [reason, setReason] = useState<Reason>(initialRideId ? 'Asked for extra money' : 'Something else');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [createdCaseId, setCreatedCaseId] = useState<number | null>(null);
  const selectedRide = rides.find((ride) => String(ride.id) === rideId);
  const ride = selectedRide ? summarizeRide(selectedRide, user?.id) : initialRideId ? { id: initialRideId, origin: 'Ride details loading', destination: '', driver: 'Driver', fare: null, date: '' } : null;
  const rideOptions = rides.map((item) => ({ id: item.id, label: rideOptionLabel(item, user?.id) }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createdCaseId) return;
    const selected = REASONS.find((item) => item.label === reason)!;
    const amountMatch = description.match(/(?:tk|৳)\s*([\d,]+(?:\.\d{1,2})?)/i);
    const amount = amountMatch ? Number(amountMatch[1].replaceAll(',', '')) : undefined;
    const input: ReportInput = {
      type: selected.type,
      description: description.trim() || reason,
      ...(rideId ? { rideId: Number(rideId) } : {}),
      ...(selectedRide?.driver_id ? { subjectId: selectedRide.driver_id } : {}),
      ...(selected.type === 'OVERCHARGE' && amount && Number.isFinite(amount) ? { amountClaimedTk: amount } : {}),
    };

    let createdId: number;
    try {
      const created = await report.mutateAsync(input);
      createdId = created.id;
      setCreatedCaseId(created.id);
    } catch {
      return;
    }

    if (files.length === 0) {
      router.push(`/account/cases/${createdId}`);
      return;
    }

    setUploading(true);
    try {
      for (const file of files) {
        const form = new FormData();
        form.append('file', await fitPhoto(file));
        await api.post(`/cases/${createdId}/evidence`, form);
      }
      router.push(`/account/cases/${createdId}`);
    } catch {
      setUploadError(true);
    } finally {
      setUploading(false);
    }
  }

  function chooseFiles(list: FileList | null) {
    const chosen = Array.from(list ?? []);
    if (chosen.length + files.length > MAX_EVIDENCE_PER_CASE) {
      setFileError(`Choose up to ${MAX_EVIDENCE_PER_CASE} files.`);
      return;
    }
    const invalid = chosen.find((file) => !!fileProblem(file));
    if (invalid) {
      setFileError(fileProblem(invalid));
      return;
    }
    setFileError(null);
    setFiles((current) => [...current, ...chosen]);
  }

  return <ReportProblemScreen
    backHref="/rider/rides"
    ride={ride}
    rideId={rideId}
    rideOptions={initialRideId ? [] : rideOptions}
    reason={reason}
    onReasonChange={setReason}
    description={description}
    onDescriptionChange={setDescription}
    files={files}
    onChooseFiles={chooseFiles}
    onRemoveFile={(index) => setFiles((current) => current.filter((_, i) => i !== index))}
    fileError={fileError}
    error={report.error}
    isPending={report.isPending || uploading}
    createdCaseId={createdCaseId}
    uploadError={uploadError}
    onRideChange={setRideId}
    onSubmit={submit}
  />;
}

export function ReportProblemPreview() {
  const [reason, setReason] = useState<Reason>('Asked for extra money');
  const [description, setDescription] = useState('He asked for Tk 50 more than the fare.');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  return <ReportProblemScreen
    backHref="/preview/cases"
    ride={{ id: 13, origin: 'Banani', destination: 'Gulshan 2', driver: 'Karim Hossain', fare: 285, date: 'Today 9:41' }}
    rideId="13"
    rideOptions={[]}
    reason={reason}
    onReasonChange={setReason}
    description={description}
    onDescriptionChange={setDescription}
    files={files}
    onChooseFiles={(list) => {
      const chosen = Array.from(list ?? []);
      const invalid = chosen.find((file) => !!fileProblem(file));
      if (invalid) { setFileError(fileProblem(invalid)); return; }
      if (chosen.length + files.length > MAX_EVIDENCE_PER_CASE) { setFileError(`Choose up to ${MAX_EVIDENCE_PER_CASE} files.`); return; }
      setFileError(null);
      setFiles((current) => [...current, ...chosen]);
      setSent(false);
    }}
    onRemoveFile={(index) => setFiles((current) => current.filter((_, i) => i !== index))}
    fileError={fileError}
    error={null}
    isPending={false}
    createdCaseId={null}
    uploadError={false}
    onRideChange={() => undefined}
    onSubmit={submit}
    previewSent={sent}
  />;
}

function ReportProblemScreen({
  backHref, ride, rideId, rideOptions, reason, onReasonChange, description, onDescriptionChange,
  files, onChooseFiles, onRemoveFile, fileError, error, isPending, createdCaseId, uploadError, onRideChange, onSubmit, previewSent = false,
}: {
  backHref: string;
  ride: RideSummary | null;
  rideId: string;
  rideOptions: Array<{ id: number; label: string }>;
  reason: Reason;
  onReasonChange: (reason: Reason) => void;
  description: string;
  onDescriptionChange: (description: string) => void;
  files: File[];
  onChooseFiles: (files: FileList | null) => void;
  onRemoveFile: (index: number) => void;
  fileError: string | null;
  error: unknown;
  isPending: boolean;
  createdCaseId: number | null;
  uploadError: boolean;
  onRideChange: (rideId: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  previewSent?: boolean;
}) {
  return (
    <main className="min-h-dvh bg-white text-slate-900">
      <header className="mx-auto flex h-14 max-w-[480px] items-center justify-between px-5">
        <Link href={backHref} aria-label="Go back" className="grid size-9 place-items-center rounded-full text-slate-700 hover:bg-slate-100"><ArrowLeft className="size-5" /></Link>
        <h1 className="text-sm font-medium">Report a problem</h1>
        <span className="size-9" aria-hidden />
      </header>

      <form id="r13-report-form" onSubmit={onSubmit} className="mx-auto max-w-[480px] px-5 pt-2 pb-32">
        <h2 className="mb-3 text-xl font-semibold tracking-tight">What went wrong?</h2>
        {rideOptions.length > 0 && !rideId && <Field label="Which ride?" className="mb-3"><select value={rideId} onChange={(event) => onRideChange(event.target.value)} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"><option value="">No ride selected</option>{rideOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></Field>}
        {ride && <div className="mb-5 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700"><CarFront className="size-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{ride.origin} to {ride.destination}</p>
            <p className="truncate text-xs text-slate-500">{ride.date}{ride.driver ? ` · ${ride.driver}` : ''}</p>
          </div>
          {ride.fare !== null && <p className="shrink-0 text-sm font-medium">{formatTk(ride.fare)}</p>}
        </div>}

        <fieldset className="space-y-1.5">
          <legend className="sr-only">Choose what went wrong</legend>
          {REASONS.map((option) => <label key={option.label} className={`flex min-h-10 cursor-pointer items-center justify-between rounded-xl border px-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700 ${reason === option.label ? 'border-teal-600 bg-teal-50/70' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
            <span>{option.label}</span>
            <input type="radio" name="problem-reason" value={option.label} checked={reason === option.label} onChange={() => onReasonChange(option.label)} className="sr-only" />
            {reason === option.label && <CheckCircle2 className="size-5 shrink-0 text-teal-700" aria-hidden />}
          </label>)}
        </fieldset>

        <Field label="Tell us more (optional)" className="mt-4">
          <Textarea rows={3} maxLength={TEXT_MAX} value={description} onChange={(event) => onDescriptionChange(event.target.value)} className="min-h-18 resize-none rounded-xl text-sm" />
        </Field>
        <label className="mt-3 flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-teal-800 hover:text-teal-900">
          <Paperclip className="size-4" aria-hidden /> Add photo or PDF (optional)
          <input type="file" accept={EVIDENCE_TYPES.join(',')} multiple className="sr-only" disabled={isPending || files.length >= MAX_EVIDENCE_PER_CASE} onChange={(event) => { onChooseFiles(event.currentTarget.files); event.currentTarget.value = ''; }} />
        </label>
        <p className="-mt-1 text-xs text-slate-500">JPEG, PNG or PDF · up to 2 MB each · up to 10 files</p>
        {files.length > 0 && <ul className="mt-2 space-y-1.5">{files.map((file, index) => <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"><Paperclip className="size-3.5 shrink-0 text-slate-500" /><span className="min-w-0 flex-1 truncate">{file.name} · {formatBytes(file.size)}</span><button type="button" onClick={() => onRemoveFile(index)} aria-label={`Remove ${file.name}`} className="grid size-6 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-200"><X className="size-3.5" /></button></li>)}</ul>}
        {fileError && <p role="alert" className="mt-2 text-xs text-rose-700">{fileError}</p>}
        <p className="mt-2 text-xs leading-5 text-slate-500">We reply within 24 hours. {ride?.driver.split(' ')[0] ?? 'The driver'} will not see your name.</p>
        <ErrorAlert error={error} title="Your report was not sent" className="mt-3" />
        {uploadError && createdCaseId && <Alert tone="warning" className="mt-3">Your report was sent, but a file could not be uploaded. <Link href={`/account/cases/${createdCaseId}`} className="font-medium underline">Open your report to add it</Link>.</Alert>}
        {previewSent && <Alert tone="success" className="mt-3">Preview only. No report was sent.</Alert>}
      </form>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-100 bg-white/95 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur">
        <div className="mx-auto max-w-[440px]">
          <Button type="submit" form="r13-report-form" loading={isPending} disabled={!!createdCaseId} className="h-12 w-full rounded-full text-sm font-semibold">{createdCaseId ? 'Report sent' : 'Send report'}</Button>
        </div>
      </div>
    </main>
  );
}

function summarizeRide(ride: RideView, riderId?: number): RideSummary {
  const ownSeat = ride.passengers.find((seat) => seat.rider_id === riderId && seat.status !== 'CANCELLED')
    ?? ride.passengers.find((seat) => seat.status !== 'CANCELLED');
  return {
    id: ride.id,
    origin: ownSeat?.origin ?? 'Pickup location',
    destination: ownSeat?.destination ?? 'Drop-off location',
    driver: driverName(ride),
    fare: ownSeat?.fare_bdt ?? ownSeat?.ceiling_bdt ?? null,
    date: formatDateTime(ride.created_at),
  };
}

function rideOptionLabel(ride: RideView, riderId?: number) {
  const seat = ride.passengers.find((item) => item.rider_id === riderId && item.status !== 'CANCELLED')
    ?? ride.passengers.find((item) => item.status !== 'CANCELLED');
  return `${seat?.origin ?? `Ride #${ride.id}`} → ${seat?.destination ?? 'Trip'}`;
}
