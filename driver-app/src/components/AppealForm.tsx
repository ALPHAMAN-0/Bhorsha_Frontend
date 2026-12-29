'use client';

import { useForm } from '@/hooks/useForm';
import { api } from '@/lib/client';
import { appealForm, MAX } from '@/lib/schemas';
import { useDriver } from './DriverProvider';
import { TextField } from './TextField';
import { ErrorText } from './ui';

/** The driver's one appeal against a strike. */
export function AppealForm({
  strikeId,
  onSent,
}: {
  strikeId: number;
  onSent: () => Promise<void>;
}) {
  const { say } = useDriver();
  const { field, submit, busy, error } = useForm(appealForm, {
    statement: '',
  });

  return (
    <form
      className="stack"
      noValidate
      onSubmit={submit(async ({ statement }) => {
        await api.appeal(strikeId, statement);
        say('Your appeal is sent.');
        await onSent();
      })}
    >
      <TextField
        label="Tell us what happened. You can appeal once."
        field={field('statement')}
        rows={4}
        maxLength={MAX.appeal}
        required
      />
      <ErrorText>{error}</ErrorText>
      <button type="submit" className="wide" disabled={busy}>
        Send appeal
      </button>
    </form>
  );
}
