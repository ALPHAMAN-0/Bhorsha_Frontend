'use client';

import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Textarea } from '@/components/ui/field';

/** Asks for a reason before something is refused, taken away or removed. */
export function ReasonDialog({
  title,
  description,
  hint,
  label = 'Reason',
  action,
  minLength = 3,
  maxLength,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  title: string;
  description?: ReactNode;
  hint?: string;
  label?: string;
  action: string;
  minLength?: number;
  maxLength: number;
  pending: boolean;
  error: unknown;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const form = useId();
  const [reason, setReason] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(reason.trim());
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form={form} variant="danger" loading={pending} disabled={reason.trim().length < minLength}>
            {action}
          </Button>
        </>
      }
    >
      <form id={form} onSubmit={submit} className="space-y-3">
        {description && <p className="text-sm text-slate-600">{description}</p>}
        <ErrorAlert error={error} title="Not saved" />
        <Field label={label} hint={hint}>
          <Textarea required maxLength={maxLength} value={reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
