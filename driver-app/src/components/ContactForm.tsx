'use client';

import { useForm } from '@/hooks/useForm';
import { api } from '@/lib/client';
import { contactForm, MAX } from '@/lib/schemas';
import type { EmergencyContact } from '@/lib/types';
import { TextField } from './TextField';
import { ErrorText } from './ui';

export function ContactForm({
  contact,
  onCancel,
  onSaved,
}: {
  contact: EmergencyContact | null;
  onCancel: (() => void) | null;
  onSaved: () => Promise<void>;
}) {
  const { field, submit, busy, error } = useForm(contactForm, {
    name: contact?.name ?? '',
    phone: contact?.phone ?? '',
    relation: contact?.relation ?? '',
  });

  return (
    <form
      className="stack"
      noValidate
      onSubmit={submit(async (typed) => {
        await api.saveEmergencyContact(typed);
        await onSaved();
      })}
    >
      <TextField
        label="Name"
        field={field('name')}
        maxLength={MAX.contactName}
        required
      />
      <TextField
        label="Phone"
        field={field('phone')}
        type="tel"
        placeholder="01XXXXXXXXX"
        required
      />
      <TextField
        label="Who are they to you? (optional)"
        field={field('relation')}
        maxLength={MAX.relation}
        placeholder="Brother"
      />
      <ErrorText>{error}</ErrorText>
      <div className="buttons">
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Go back
          </button>
        )}
        <button type="submit" disabled={busy}>
          Save contact
        </button>
      </div>
    </form>
  );
}
