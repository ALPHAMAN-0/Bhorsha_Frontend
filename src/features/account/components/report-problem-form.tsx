'use client';

import { ArrowLeft, CarFront, CheckCircle2, Paperclip, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { EVIDENCE_TYPES, fileProblem, fitPhoto, formatBytes, MAX_EVIDENCE_PER_CASE } from '@/features/cases/evidence';
import type { CaseType } from '@/features/cases/types';
import { useSession } from '@/features/identity/hooks';
import { useMyRides, useRide } from '@/features/trips/hooks';
import { driverName, type RideView } from '@/features/trips/types';
import { api } from '@/lib/api/client';
import { formatDateTime, formatTk } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { useStartAgain } from '@/lib/use-on-leave';
import { useReportProblem } from '../hooks';
import { TEXT_MAX } from '../types';
import { peopleOf } from './my-cases';

const REASONS = [
  { label: 'Unsafe driving', type: 'SAFETY' },
  { label: 'Asked for extra money', type: 'OVERCHARGE' },
  { label: 'Rude behaviour', type: 'CONDUCT' },
  { label: 'Lost something in the car', type: 'OTHER' },
  { label: 'Something else', type: 'OTHER' },
] as const satisfies ReadonlyArray<{ label: string; type: CaseType }>;

type Reason = (typeof REASONS)[number]['label'];
type RideSummary = { origin: string; destination: string; driver: string; fare: number | null; date: string };

const typeOf = (reason: Reason): CaseType => REASONS.find((item) => item.label === reason)!.type;

/** R13: report a problem with a ride, with photos or papers if there are any. */
export function ReportProblemForm({ rideId }: { rideId?: number }) {
  const { key, done } = useStartAgain();
  return <ReportForm key={key} rideId={rideId} onSent={done} />;
}

function ReportForm({ rideId: initialRideId, onSent }: { rideId?: number; onSent: () => void }) {
  const router = useRouter();
  const { data: user } = useSession();
  const newest = useMyRides(1, 20, false);
  const rides = newest.data?.items ?? [];
  const [rideId, setRideId] = useState(initialRideId ? String(initialRideId) : '');
  const listed = rides.find((one) => String(one.id) === rideId);
  // A ride that is not among the newest 20 is read by itself.
  const older = useRide(rideId && newest.isSuccess && !listed ? Number(rideId) : null).data;
  const ride = listed ?? older;

  const [reason, setReason] = useState<Reason>(initialRideId ? 'Asked for extra money' : 'Something else');
  const type = typeOf(reason);
  const [chosenPerson, setChosenPerson] = useState<string | null>(null);
  const people = ride ? peopleOf(ride, user?.id) : [];
  const personId = chosenPerson ?? (people[0] ? String(people[0].id) : '');

  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const report = useReportProblem();
  /** The report is in, but a file did not go up. */
  const [createdCaseId, setCreatedCaseId] = useState<number | null>(null);
  const form = useForm(() => import('../forms').then((rules) => (type === 'OVERCHARGE' ? rules.reportForm.OVERCHARGE : rules.reportForm.OTHER)), {
    description: '',
    amount: '',
  });

  async function send(checked: { description: string; amount?: number }) {
    if (createdCaseId) return;
    const created = await report.mutateAsync({
      type,
      description: checked.description || reason,
      ...(rideId ? { rideId: Number(rideId) } : {}),
      ...(personId ? { subjectId: Number(personId) } : {}),
      ...(checked.amount !== undefined ? { amountClaimedTk: checked.amount } : {}),
    });
    onSent();
    try {
      for (const file of files) {
        const body = new FormData();
        body.append('file', await fitPhoto(file));
        await api.post(`/cases/${created.id}/evidence`, body);
      }
    } catch {
      setCreatedCaseId(created.id);
      return;
    }
    router.push(`/account/cases/${created.id}`);
  }

  function chooseFiles(list: FileList | null) {
    const found = checkFiles(files, list);
    setFileError(found.problem);
    if (!found.problem) setFiles(found.files);
  }

  const backHref = initialRideId && user?.role === 'RIDER' ? '/rider/rides' : '/account/cases';
  return (
    <ReportProblemScreen
      backHref={backHref}
      ride={ride ? summarizeRide(ride, user?.id) : null}
      reason={reason}
      onReasonChange={setReason}
      files={files}
      onChooseFiles={chooseFiles}
      onRemoveFile={(index) => setFiles((current) => current.filter((_, at) => at !== index))}
      fileError={fileError}
      // Still busy after it was sent: the next page is on its way.
      busy={form.busy || (report.isSuccess && createdCaseId === null)}
      sent={createdCaseId !== null}
      formProps={form.sendTo(send)}
      choices={
        <>
          {!initialRideId && rides.length > 0 && (
            <Field label="Which ride?">
              <Select
                value={rideId}
                onChange={(event) => {
                  setRideId(event.target.value);
                  setChosenPerson(null);
                }}
              >
                <option value="">Not about a ride</option>
                {rides.map((one) => (
                  <option key={one.id} value={one.id}>
                    {rideOptionLabel(one, user?.id)}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {people.length > 1 && (
            <Field label="Who is it about?">
              <Select value={personId} onChange={(event) => setChosenPerson(event.target.value)}>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.label}
                  </option>
                ))}
                <option value="">Nobody in particular</option>
              </Select>
            </Field>
          )}
        </>
      }
      amount={
        <Field label="How much too much? (Tk)" hint="The fare locked at booking is on your receipt." error={form.problem('amount')}>
          <Input inputMode="decimal" placeholder="50" {...form.text('amount')} />
        </Field>
      }
      description={
        <Field label="Tell us more (optional)" error={form.problem('description')}>
          <Textarea rows={3} maxLength={TEXT_MAX} {...form.text('description')} />
        </Field>
      }
      answer={
        <>
          <ErrorAlert error={form.error} title="Your report was not sent" />
          {createdCaseId && (
            <Alert tone="warning" title="Your report is sent, but not every file">
              <Link href={`/account/cases/${createdCaseId}`} className="font-medium underline underline-offset-2">
                Open your report
              </Link>{' '}
              to add the rest.
            </Alert>
          )}
        </>
      }
    />
  );
}

/** The same screen with a made-up ride, to look at it without the API. */
export function ReportProblemPreview() {
  const [reason, setReason] = useState<Reason>('Asked for extra money');
  const [amount, setAmount] = useState('50');
  const [description, setDescription] = useState('He asked for Tk 50 more than the fare.');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  return (
    <ReportProblemScreen
      backHref="/"
      ride={{ origin: 'Banani', destination: 'Gulshan 2', driver: 'Karim Hossain', fare: 285, date: 'Today 9:41' }}
      reason={reason}
      onReasonChange={setReason}
      files={files}
      onChooseFiles={(list) => {
        const found = checkFiles(files, list);
        setFileError(found.problem);
        if (!found.problem) setFiles(found.files);
      }}
      onRemoveFile={(index) => setFiles((current) => current.filter((_, at) => at !== index))}
      fileError={fileError}
      busy={false}
      sent={false}
      formProps={{
        onSubmit: (event) => {
          event.preventDefault();
          setSent(true);
        },
      }}
      choices={<Alert title="Preview with a made-up ride">Nothing here is real, and nothing is sent.</Alert>}
      amount={
        <Field label="How much too much? (Tk)">
          <Input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
      }
      description={
        <Field label="Tell us more (optional)">
          <Textarea rows={3} maxLength={TEXT_MAX} value={description} onChange={(event) => setDescription(event.target.value)} />
        </Field>
      }
      answer={sent && <Alert tone="success">Preview only. No report was sent.</Alert>}
    />
  );
}

function ReportProblemScreen({
  backHref,
  ride,
  reason,
  onReasonChange,
  files,
  onChooseFiles,
  onRemoveFile,
  fileError,
  busy,
  sent,
  formProps,
  choices,
  amount,
  description,
  answer,
}: {
  backHref: string;
  ride: RideSummary | null;
  reason: Reason;
  onReasonChange: (reason: Reason) => void;
  files: File[];
  onChooseFiles: (files: FileList | null) => void;
  onRemoveFile: (index: number) => void;
  fileError: string | null;
  busy: boolean;
  sent: boolean;
  formProps: React.ComponentProps<'form'>;
  /** The ride and the person, when there is something to choose. */
  choices: ReactNode;
  /** Only for "Asked for extra money". */
  amount: ReactNode;
  description: ReactNode;
  answer: ReactNode;
}) {
  const type = typeOf(reason);
  return (
    <main className="min-h-dvh bg-white text-ink">
      <header className="mx-auto flex h-14 max-w-[480px] items-center justify-between px-5">
        <Link href={backHref} aria-label="Go back" className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-subtle">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="text-sm font-semibold">Report a problem</h1>
        <span className="size-10" aria-hidden />
      </header>

      <form id="r13-report-form" className="mx-auto max-w-[480px] space-y-4 px-5 pt-2 pb-32" {...formProps}>
        <h2 className="text-xl font-bold tracking-tight">What went wrong?</h2>
        {ride && (
          <div className="flex items-center gap-3 rounded-xl bg-subtle px-3 py-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-tint text-brand">
              <CarFront className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {ride.origin} to {ride.destination}
              </p>
              <p className="truncate text-xs text-muted">
                {ride.date} · {ride.driver}
              </p>
            </div>
            {ride.fare !== null && <p className="shrink-0 text-sm font-semibold">{formatTk(ride.fare)}</p>}
          </div>
        )}
        {choices}

        <fieldset className="space-y-1.5">
          <legend className="sr-only">Choose what went wrong</legend>
          {REASONS.map(({ label }) => (
            <label
              key={label}
              className={`flex min-h-11 cursor-pointer items-center justify-between rounded-xl border px-3.5 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                reason === label ? 'border-focus bg-brand-pale font-semibold' : 'border-edge bg-white hover:bg-subtle'
              }`}
            >
              <span>{label}</span>
              <input type="radio" name="problem-reason" value={label} checked={reason === label} onChange={() => onReasonChange(label)} className="sr-only" />
              {reason === label && <CheckCircle2 className="size-5 shrink-0 text-brand" aria-hidden />}
            </label>
          ))}
        </fieldset>
        {type === 'SAFETY' && (
          <Alert tone="warning">
            In danger right now? Do not wait for an answer here: call{' '}
            <a href="tel:999" className="font-semibold underline underline-offset-2">
              999
            </a>
            .
          </Alert>
        )}
        {type === 'OVERCHARGE' && amount}
        {description}

        <div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-brand hover:text-brand-dark has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus">
            <Paperclip className="size-4" aria-hidden /> Add photo or PDF (optional)
            <input
              type="file"
              accept={EVIDENCE_TYPES.join(',')}
              multiple
              className="sr-only"
              disabled={busy || files.length >= MAX_EVIDENCE_PER_CASE}
              onChange={(event) => {
                onChooseFiles(event.currentTarget.files);
                event.currentTarget.value = '';
              }}
            />
          </label>
          <p className="text-xs text-muted">JPEG, PNG or PDF, up to 2 MB each and {MAX_EVIDENCE_PER_CASE} files</p>
          {files.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {files.map((file, index) => (
                <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center gap-2 rounded-lg bg-subtle px-3 py-2 text-xs">
                  <Paperclip className="size-3.5 shrink-0 text-muted" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">
                    {file.name} · {formatBytes(file.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveFile(index)}
                    aria-label={`Remove ${file.name}`}
                    className="grid size-7 shrink-0 place-items-center rounded-full text-muted hover:bg-line"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {fileError && (
            <p role="alert" className="mt-2 text-xs text-danger">
              {fileError}
            </p>
          )}
        </div>
        <p className="text-xs leading-5 text-muted">A person at Bhorsha Ride reads every report. Whoever it is about will not see your name.</p>
        {answer}
      </form>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur">
        <div className="mx-auto max-w-[440px]">
          <Button type="submit" form="r13-report-form" size="lg" loading={busy} disabled={sent} className="w-full">
            {sent ? 'Report sent' : 'Send report'}
          </Button>
        </div>
      </div>
    </main>
  );
}

/** The files chosen so far with the new ones, or what is wrong with a new one. */
function checkFiles(files: File[], list: FileList | null): { files: File[]; problem: string | null } {
  const chosen = Array.from(list ?? []);
  if (chosen.length + files.length > MAX_EVIDENCE_PER_CASE) return { files, problem: `Choose up to ${MAX_EVIDENCE_PER_CASE} files.` };
  const problem = chosen.map(fileProblem).find((one) => one !== null) ?? null;
  return { files: problem ? files : [...files, ...chosen], problem };
}

const ownSeat = (ride: RideView, riderId?: number) =>
  ride.passengers.find((seat) => seat.rider_id === riderId && seat.status !== 'CANCELLED') ??
  ride.passengers.find((seat) => seat.status !== 'CANCELLED') ??
  ride.passengers[0];

function summarizeRide(ride: RideView, riderId?: number): RideSummary {
  const seat = ownSeat(ride, riderId);
  return {
    origin: seat?.origin ?? 'Pickup',
    destination: seat?.destination ?? 'drop-off',
    driver: ride.driver_id === null ? 'No driver' : driverName(ride),
    fare: seat?.fare_bdt ?? null,
    date: formatDateTime(ride.created_at),
  };
}

function rideOptionLabel(ride: RideView, riderId?: number): string {
  const seat = ownSeat(ride, riderId);
  return seat?.origin && seat.destination
    ? `${seat.origin} to ${seat.destination}, ${formatDateTime(ride.created_at)}`
    : `Ride #${ride.id}, ${formatDateTime(ride.created_at)}`;
}
