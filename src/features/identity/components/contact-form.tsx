'use client';

import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { useForm } from '@/lib/forms/use-form';
import { localPhone } from '@/lib/phone';
import { useSaveEmergencyContact } from '../hooks';
import { type EmergencyContact, MAX } from '../types';
import { PhoneField } from './fields';

/** Who gets a text message when this person presses SOS. On the account page and on the safety page. */
export function ContactForm({ contact }: { contact: EmergencyContact | null }) {
  const save = useSaveEmergencyContact();
  const remove = useSaveEmergencyContact();
  const form = useForm(() => import('../forms').then((rules) => rules.contactForm), { name: contact?.name ?? '', phone: localPhone(contact?.phone ?? ''), relation: contact?.relation ?? '' });

  return (
    <form className="space-y-4" {...form.sendTo((input) => save.mutateAsync(input))}>
      {!contact && <Alert tone="warning">Nobody gets a text message when you press SOS until you add someone here.</Alert>}
      <Field label="Their name" error={form.problem('name')}>
        <Input required maxLength={MAX.contactName} autoComplete="off" {...form.text('name')} />
      </Field>
      <PhoneField label="Their phone number" autoComplete="off" required {...form.text('phone')} error={form.problem('phone')} />
      <Field label="Who are they to you? (optional)" error={form.problem('relation')}>
        <Input maxLength={MAX.relation} placeholder="Sister" {...form.text('relation')} />
      </Field>
      <ErrorAlert error={form.error ?? remove.error} title="Your emergency contact was not changed" />
      {form.sent && <Alert tone="success">Saved.</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={form.busy} disabled={!form.changed || form.sent || remove.isPending}>
          Save contact
        </Button>
        {contact && (
          <Button
            variant="secondary"
            disabled={form.busy}
            loading={remove.isPending}
            onClick={() => remove.mutate(null, { onSuccess: () => form.reset({ name: '', phone: '', relation: '' }) })}
          >
            Remove
          </Button>
        )}
      </div>
    </form>
  );
}
