'use client';

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Select, Textarea } from '@/components/ui/field';
import { useSession } from '@/features/identity/hooks';
import { humanize } from '@/lib/format';
import { useUpdateCase } from '@/features/cases/hooks';
import { CLOSED_CASE_STATUSES, type CaseStatus, type SupportCase } from '@/features/cases/types';

/** Focuses a success notice after an action changes the available controls. */
export function SuccessMessage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} tabIndex={-1} className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
      <Alert tone="success">{children}</Alert>
    </div>
  );
}

const NEXT_STATUSES: Record<string, CaseStatus[]> = {
  OPEN: ['UNDER_REVIEW', 'UPHELD', 'DISMISSED', 'WITHDRAWN'],
  UNDER_REVIEW: ['UPHELD', 'DISMISSED', 'WITHDRAWN'],
};

export function CaseActions({ item }: { item: SupportCase }) {
  const { data: me } = useSession();
  const update = useUpdateCase(item.id);
  const [chosen, setStatus] = useState<CaseStatus | ''>('');
  const [resolution, setResolution] = useState('');
  const closed = CLOSED_CASE_STATUSES.includes(item.status);
  const options = NEXT_STATUSES[item.status] ?? [];
  const status = chosen !== '' && options.includes(chosen) ? chosen : '';
  const needsResolution = status === 'UPHELD' || status === 'DISMISSED';

  if (closed) {
    return (
      <Alert tone="info" title="This case is closed">
        A case that is upheld, dismissed or withdrawn can no longer change.
      </Alert>
    );
  }

  const assignToMe = () => {
    if (!me) return;
    update.mutate({ assignedTo: me.id, ...(item.status === 'OPEN' ? { status: 'UNDER_REVIEW' as const } : {}) });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!status) return;
    update.mutate(
      { status, ...(resolution.trim() ? { resolution: resolution.trim() } : {}) },
      { onSuccess: () => { setStatus(''); setResolution(''); } },
    );
  };

  return (
    <Card>
      <CardHeader title="Actions" description="The API decides who may do what: if it refuses, its reason is shown here." />
      <CardBody className="space-y-5">
        {update.error && <ErrorAlert error={update.error} title="The change was refused" />}
        {update.isSuccess && !update.isPending && <SuccessMessage>Saved.</SuccessMessage>}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={assignToMe} loading={update.isPending} disabled={!me || item.assigned_to === me.id}>
            {item.assigned_to === me?.id ? 'Assigned to you' : 'Assign to me'}
          </Button>
          {item.assigned_to !== null && item.assigned_to !== me?.id && (
            <span className="text-sm text-slate-600">Currently with officer #{item.assigned_to}.</span>
          )}
        </div>
        <form onSubmit={submit} className="space-y-3 border-t border-slate-100 pt-4">
          <Field label="Change status" className="max-w-xs">
            <Select value={status} onChange={(event) => setStatus(event.target.value as CaseStatus | '')}>
              <option value="">Choose a status</option>
              {options.map((option) => <option key={option} value={option}>{humanize(option)}</option>)}
            </Select>
          </Field>
          <Field label="Resolution" hint={needsResolution ? 'Required to uphold or dismiss, and the case must be assigned.' : 'Optional until the case is resolved.'}>
            <Textarea value={resolution} maxLength={4000} required={needsResolution} onChange={(event) => setResolution(event.target.value)} />
          </Field>
          <Button type="submit" variant="secondary" disabled={!status} loading={update.isPending}>Save status</Button>
        </form>
      </CardBody>
    </Card>
  );
}
