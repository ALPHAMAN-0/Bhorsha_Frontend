'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Pagination } from '@/components/ui/table';
import { CASE_TYPES, type CaseType } from '@/features/cases/types';
import { useSession } from '@/features/identity/hooks';
import { useMyRides } from '@/features/trips/hooks';
import { driverName, riderName, type RideView } from '@/features/trips/types';
import { formatDateTime } from '@/lib/format';
import { useMyCases, useReportProblem } from '../hooks';
import { CASE_TYPE_TEXT, REPORT_STATUS, TEXT_MAX } from '../types';

/** /account/cases: report a problem (about a ride with ?ride=), and follow the ones reported. */
export function MyCases() {
  const router = useRouter();
  const rideId = Number(useSearchParams().get('ride')) || undefined;
  useEffect(() => {
    if (rideId) router.replace(`/report-problem?ride=${rideId}`);
  }, [rideId, router]);
  if (rideId) return <Skeleton className="h-96 w-full" />;
  return (
    <div className="max-w-3xl space-y-6">
      <ReportForm key={rideId} rideId={rideId} />
      <CaseList />
    </div>
  );
}

/** The other people on a ride, for "who is it about". */
export function peopleOf(ride: RideView, myId: number | undefined): Array<{ id: number; label: string }> {
  const people = ride.passengers
    .filter((seat) => seat.rider_id !== myId && seat.status !== 'CANCELLED')
    .map((seat) => ({ id: seat.rider_id, label: ride.driver_id === myId ? `Your rider, ${riderName(seat)}` : `Co-rider ${riderName(seat)}` }));
  return ride.driver_id !== null && ride.driver_id !== myId ? [{ id: ride.driver_id, label: `The driver, ${driverName(ride)}` }, ...people] : people;
}

function ReportForm({ rideId: initialRideId }: { rideId?: number }) {
  const router = useRouter();
  const { data: user } = useSession();
  const rides = useMyRides(1, 20, false).data?.items ?? [];
  const report = useReportProblem();
  const [type, setType] = useState<CaseType>(initialRideId ? 'OVERCHARGE' : 'OTHER');
  const [rideId, setRideId] = useState(initialRideId ? String(initialRideId) : '');
  const [subjectId, setSubjectId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const ride = rides.find((one) => String(one.id) === rideId);
  const people = ride ? peopleOf(ride, user?.id) : [];

  function submit(event: FormEvent) {
    event.preventDefault();
    report.mutate(
      {
        type,
        description: description.trim(),
        ...(rideId ? { rideId: Number(rideId) } : {}),
        ...(subjectId ? { subjectId: Number(subjectId) } : {}),
        ...(type === 'OVERCHARGE' ? { amountClaimedTk: Number(amount) } : {}),
      },
      { onSuccess: (created) => router.push(`/account/cases/${created.id}`) },
    );
  }

  return (
    <Card>
      <CardBody>
        <form onSubmit={submit} className="space-y-4">
          <Field label="What happened?">
            <Select value={type} onChange={(e) => setType(e.target.value as CaseType)}>
              {CASE_TYPES.map((value) => (
                <option key={value} value={value}>
                  {CASE_TYPE_TEXT[value]}
                </option>
              ))}
            </Select>
          </Field>
          {type === 'SAFETY' && (
            <Alert tone="warning">
              In danger right now? Do not wait for an answer here: call{' '}
              <a href="tel:999" className="font-semibold underline underline-offset-2">
                999
              </a>
              .
            </Alert>
          )}
          {(rides.length > 0 || rideId) && (
            <Field label="Which ride?">
              <Select
                value={rideId}
                onChange={(e) => {
                  setRideId(e.target.value);
                  setSubjectId('');
                }}
              >
                <option value="">Not about a ride</option>
                {rideId && !ride && <option value={rideId}>Ride #{rideId}</option>}
                {rides.map((one) => (
                  <option key={one.id} value={one.id}>
                    #{one.id}, {formatDateTime(one.created_at)}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {people.length > 0 && (
            <Field label="Who is it about?">
              <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">Nobody in particular</option>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.label}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {type === 'OVERCHARGE' && (
            <Field label="How much too much? (Tk)" hint="The fare locked at booking is on your receipt.">
              <Input type="number" inputMode="decimal" required min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
          )}
          <Field label="Tell us what happened" hint={`${description.length}/${TEXT_MAX}`}>
            <Textarea required rows={5} maxLength={TEXT_MAX} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <ErrorAlert error={report.error} title="Your report was not sent" />
          <Button type="submit" loading={report.isPending || report.isSuccess} disabled={!description.trim()}>
            Send report
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function CaseList() {
  const [page, setPage] = useState(1);
  const cases = useMyCases(page);
  return (
    <Card>
      <CardHeader title="Your reports" />
      {cases.isError ? (
        <CardBody>
          <ErrorAlert error={cases.error} title="Your reports did not load" />
        </CardBody>
      ) : cases.isPending ? (
        <CardBody>
          <Skeleton className="h-24 w-full" />
        </CardBody>
      ) : cases.data.items.length === 0 ? (
        <EmptyState title="You have not reported anything" />
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {cases.data.items.map((one) => (
              <li key={one.id}>
                <Link
                  href={`/account/cases/${one.id}`}
                  className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
                      {CASE_TYPE_TEXT[one.type]}
                      <Badge tone={REPORT_STATUS[one.status].tone}>{REPORT_STATUS[one.status].label}</Badge>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-slate-600">{one.description}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      Case #{one.id}, {formatDateTime(one.created_at)}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <Pagination {...cases.data.meta} onPage={setPage} />
        </>
      )}
    </Card>
  );
}
