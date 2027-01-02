'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CarFront, CheckCircle2, Paperclip, X } from 'lucide-react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/field';
import { formatDateTime, formatTk } from '@/lib/format';
import { useSession } from '@/features/identity/hooks';
import { EVIDENCE_TYPES, fileProblem, fitPhoto, formatBytes, MAX_EVIDENCE_PER_CASE } from '@/features/cases/evidence';
import { riderReportSchema, REPORT_REASONS } from './validation';
import { addReportEvidence } from './api';
import { useCreateReport, useMyReportRide, useMyReportRides } from './hooks';
import type { ReportRide } from './api';

const REASON_TYPES = {
  'Unsafe driving': 'SAFETY',
  'Asked for extra money': 'OVERCHARGE',
  'Rude behaviour': 'CONDUCT',
  'Lost something in the car': 'OTHER',
  'Something else': 'OTHER',
} as const;

type Reason = (typeof REPORT_REASONS)[number];

export function ReportProblemForm({ initialRideId }: { initialRideId?: number }) {
  const router = useRouter();
  const { data: user, isPending: sessionPending } = useSession();
  const ridesQuery = useMyReportRides();
  const report = useCreateReport();
  const rides = ridesQuery.data?.items ?? [];
  const [rideId, setRideId] = useState(initialRideId ? String(initialRideId) : '');
  const [reason, setReason] = useState<Reason>(initialRideId ? 'Asked for extra money' : 'Something else');
  const [details, setDetails] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState('');
  const [uploadError, setUploadError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [createdCaseId, setCreatedCaseId] = useState<number | null>(null);
  const [uploadedCount, setUploadedCount] = useState(0);

  const rideInList = rides.find((ride) => String(ride.id) === rideId);
  const missingRequestedRide = initialRideId !== undefined && ridesQuery.isSuccess && !rides.some((ride) => ride.id === initialRideId);
  const requestedRideQuery = useMyReportRide(missingRequestedRide ? initialRideId : null);
  const selectedRide = rideInList ?? requestedRideQuery.data;
  const rideSummary = selectedRide ? summarizeRide(selectedRide, user?.id) : null;
  const isPending = report.isPending || uploading;

  function chooseFiles(list: FileList | null) {
    const chosen = Array.from(list ?? []);
    if (chosen.length + files.length > MAX_EVIDENCE_PER_CASE) {
      setFileError(`Choose up to ${MAX_EVIDENCE_PER_CASE} files.`);
      return;
    }
    const invalid = chosen.find((file) => !!fileProblem(file));
    if (invalid) {
      setFileError(fileProblem(invalid) ?? 'That file cannot be attached.');
      return;
    }
    setFileError('');
    setFiles((current) => [...current, ...chosen]);
  }

  async function uploadEvidence(caseId: number, startAt = 0) {
    setUploading(true);
    setUploadError(false);
    try {
      for (let index = startAt; index < files.length; index += 1) {
        const form = new FormData();
        form.append('file', await fitPhoto(files[index]));
        await addReportEvidence(caseId, form);
        setUploadedCount(index + 1);
      }
      setFiles([]);
    } catch {
      setUploadError(true);
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sessionPending || !user || createdCaseId) return;
    const parsed = riderReportSchema.safeParse({ reason, details });
    if (!parsed.success) return;

    const type = REASON_TYPES[parsed.data.reason];
    const amountMatch = parsed.data.details.match(/(?:tk|৳)\s*([\d,]+(?:\.\d{1,2})?)/i);
    const amount = amountMatch ? Number(amountMatch[1].replaceAll(',', '')) : undefined;
    const subjectId = selectedRide?.driver_id === user?.id
      ? selectedRide.passengers.find((seat) => seat.rider_id !== user.id && seat.status !== 'CANCELLED')?.rider_id
      : selectedRide?.driver_id ?? undefined;

    try {
      const created = await report.mutateAsync({
        type,
        description: parsed.data.details || parsed.data.reason,
        ...(rideId ? { rideId: Number(rideId) } : {}),
        ...(subjectId ? { subjectId } : {}),
        ...(type === 'OVERCHARGE' && amount && Number.isFinite(amount) ? { amountClaimedTk: amount } : {}),
      });
      setCreatedCaseId(created.id);
      if (files.length) await uploadEvidence(created.id);
    } catch {
      // The mutation error is rendered below with the backend's request reference.
    }
  }

  const retryUploads = () => createdCaseId && void uploadEvidence(createdCaseId, uploadedCount);

  return <main className="min-h-dvh bg-white text-slate-900">
    <header className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-7 lg:h-[72px] lg:px-8">
      <button type="button" onClick={() => router.back()} aria-label="Go back" className="grid size-9 place-items-center rounded-full text-slate-700 hover:bg-slate-100"><ArrowLeft className="size-5" /></button>
      <h1 className="text-sm font-medium">Report a problem</h1>
      <span className="size-9" aria-hidden />
    </header>

    <form id="r13-report-form" onSubmit={submit} className="mx-auto max-w-6xl px-5 pt-2 pb-32 sm:px-7 md:pb-8 lg:px-8">
      <div className="mb-5 lg:mb-6"><h2 className="text-xl font-semibold tracking-tight lg:text-2xl">What went wrong?</h2><p className="mt-1 hidden text-sm text-slate-500 md:block">Tell us what happened on your ride so our support team can review it.</p></div>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)] lg:gap-6">
      <section className="min-w-0">
      {(!initialRideId || (missingRequestedRide && requestedRideQuery.isError)) && <Field label="Which ride?" className="mb-3">
        <select value={rideId} onChange={(event) => setRideId(event.target.value)} disabled={isPending || !!createdCaseId} className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20">
          <option value="">No ride selected</option>
          {rides.map((ride) => <option key={ride.id} value={ride.id}>{rideOptionLabel(ride, user?.id)}</option>)}
        </select>
      </Field>}
      {ridesQuery.isPending && <p className="mb-3 text-xs text-slate-500">Loading your recent rides…</p>}
      {ridesQuery.error && <ErrorAlert error={ridesQuery.error} title="Could not load your rides" className="mb-3" />}
      {missingRequestedRide && requestedRideQuery.isError && <Alert tone="warning" className="mb-3">Ride #{initialRideId} could not be loaded. You can report the problem without linking a ride.</Alert>}
      {rideSummary && <div className="mb-5 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700"><CarFront className="size-5" aria-hidden /></span>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{rideSummary.origin} to {rideSummary.destination}</p><p className="truncate text-xs text-slate-500">{rideSummary.date}{rideSummary.driver ? ` · ${rideSummary.driver}` : ''}</p></div>
        {rideSummary.fare !== null && <p className="shrink-0 text-sm font-medium">{formatTk(rideSummary.fare)}</p>}
      </div>}

      <fieldset disabled={!!createdCaseId} className="space-y-1.5 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0">
        <legend className="sr-only">Choose what went wrong</legend>
        {REPORT_REASONS.map((option) => <label key={option} className={`flex min-h-11 cursor-pointer items-center justify-between rounded-xl border px-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700 ${reason === option ? 'border-teal-600 bg-teal-50/70' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
          <span>{option}</span><input type="radio" name="problem-reason" value={option} checked={reason === option} onChange={() => setReason(option)} className="sr-only" />{reason === option && <CheckCircle2 className="size-5 shrink-0 text-teal-700" aria-hidden />}
        </label>)}
      </fieldset>

      </section>
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <Field label="Tell us more (optional)" className="mt-1">
        <Textarea rows={3} maxLength={4000} value={details} disabled={!!createdCaseId} onChange={(event) => setDetails(event.target.value)} className="min-h-20 resize-none rounded-xl text-sm" />
      </Field>
      <label className={`mt-3 flex min-h-10 items-center gap-2 text-sm font-medium text-teal-800 ${createdCaseId || files.length >= MAX_EVIDENCE_PER_CASE ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:text-teal-900'}`}>
        <Paperclip className="size-4" aria-hidden /> Add photo or PDF (optional)
        <input type="file" accept={EVIDENCE_TYPES.join(',')} multiple className="sr-only" disabled={isPending || !!createdCaseId || files.length >= MAX_EVIDENCE_PER_CASE} onChange={(event) => { chooseFiles(event.currentTarget.files); event.currentTarget.value = ''; }} />
      </label>
      <p className="-mt-1 text-xs text-slate-500">JPEG, PNG or PDF · up to 2 MB each · up to {MAX_EVIDENCE_PER_CASE} files</p>
      {files.length > 0 && <ul className="mt-2 space-y-1.5">{files.map((file, index) => <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"><Paperclip className="size-3.5 shrink-0 text-slate-500" /><span className="min-w-0 flex-1 truncate">{file.name} · {formatBytes(file.size)}</span>{!createdCaseId && <button type="button" onClick={() => setFiles((current) => current.filter((_, i) => i !== index))} aria-label={`Remove ${file.name}`} className="grid size-7 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-200"><X className="size-3.5" /></button>}</li>)}</ul>}
      {fileError && <p role="alert" className="mt-2 text-xs text-rose-700">{fileError}</p>}
      <p className="mt-2 text-xs leading-5 text-slate-500">We reply within 24 hours. {rideSummary?.driver.split(' ')[0] ?? 'The driver'} will not see your name.</p>
      <ErrorAlert error={report.error} title="Your report was not sent" className="mt-3" />
      {createdCaseId && <Alert tone={uploadError ? 'warning' : 'success'} className="mt-3">{uploadError ? `Report #${createdCaseId} was sent, but one or more files could not be uploaded.` : `Report #${createdCaseId} was sent to support.`}</Alert>}
      {uploadError && createdCaseId && <Button type="button" variant="secondary" className="mt-3 w-full" loading={uploading} onClick={retryUploads}>Retry file upload</Button>}
      <Button type="submit" loading={isPending || sessionPending} disabled={sessionPending || !user || !!createdCaseId} className="mt-5 hidden h-11 w-full rounded-full text-sm font-semibold md:block">{createdCaseId ? 'Report sent' : 'Send report'}</Button>
      </section>
      </div>
    </form>

    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-100 bg-white/95 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur md:hidden">
      <div className="mx-auto max-w-6xl"><Button type="submit" form="r13-report-form" loading={isPending || sessionPending} disabled={sessionPending || !user || !!createdCaseId} className="h-12 w-full rounded-full text-sm font-semibold">{createdCaseId ? 'Report sent' : 'Send report'}</Button></div>
    </div>
  </main>;
}

function summarizeRide(ride: ReportRide, userId?: number) {
  const seat = ride.passengers.find((passenger) => passenger.rider_id === userId && passenger.status !== 'CANCELLED')
    ?? ride.passengers.find((passenger) => passenger.status !== 'CANCELLED');
  return {
    origin: seat?.origin ?? 'Pickup location',
    destination: seat?.destination ?? 'Drop-off location',
    driver: ride.driver_id === userId ? seat?.rider_first_name ?? 'Rider' : ride.driver_first_name ?? 'Driver',
    fare: seat?.fare_bdt ?? seat?.ceiling_bdt ?? null,
    date: formatDateTime(ride.created_at),
  };
}

function rideOptionLabel(ride: ReportRide, userId?: number) {
  const seat = ride.passengers.find((passenger) => passenger.rider_id === userId && passenger.status !== 'CANCELLED')
    ?? ride.passengers.find((passenger) => passenger.status !== 'CANCELLED');
  return `${seat?.origin ?? `Ride #${ride.id}`} → ${seat?.destination ?? 'Trip'}`;
}
