'use client';

import { type ReactNode, useId } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Textarea } from '@/components/ui/field';
import { useForm } from '@/lib/forms/use-form';

/** Asks for a reason before something is refused, taken away or removed. The lengths are those of the API. */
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
  const id = useId();
  const form = useForm(() => import('@/lib/forms/fields').then((rules) => rules.reasonForm(minLength, maxLength)), { reason: '' });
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
          <Button type="submit" form={id} variant="danger" loading={pending}>
            {action}
          </Button>
        </>
      }
    >
      <form id={id} className="space-y-3" {...form.sendTo((checked) => onSubmit(checked.reason))}>
        {description && <p className="text-sm text-muted">{description}</p>}
        <ErrorAlert error={error} title="Not saved" />
        <Field label={label} hint={hint} error={form.problem('reason')}>
          <Textarea required maxLength={maxLength} {...form.text('reason')} />
        </Field>
      </form>
    </Dialog>
  );
}
