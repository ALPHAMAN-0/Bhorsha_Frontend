'use client';

import { type FormEvent, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';
import { Field, Input, Segmented } from '@/components/ui/field';
import { PhoneField } from '@/features/identity/components/fields';
import {
  useEmergencyContact,
  useGender,
  useMySuspensions,
  useSaveEmergencyContact,
  useSaveGender,
  useSession,
  useUpdateUser,
} from '@/features/identity/hooks';
import type { EmergencyContact, Gender, SessionUser } from '@/features/identity/types';
import { formatDateTime } from '@/lib/format';
import { isPhone, normalizePhone } from '@/lib/phone';

/** /account: who I am, who gets my SOS, and whether I am suspended. */
export function Profile() {
  const { data: user } = useSession();
  const contact = useEmergencyContact();
  return (
    <div className="max-w-2xl space-y-6">
      <Suspensions />
      {user ? <DetailsForm key={user.id} user={user} /> : <Skeleton className="h-64 w-full" />}
      {contact.isError ? (
        <ErrorAlert error={contact.error} title="Your emergency contact did not load" />
      ) : contact.isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <ContactForm contact={contact.data} />
      )}
      {user?.role === 'RIDER' && <WomenOnly />}
    </div>
  );
}

/** Suspensions in force; past ones are listed with the strikes. */
export function Suspensions() {
  const active = useMySuspensions().data?.filter((suspension) => suspension.active) ?? [];
  return active.map((suspension) => (
    <Alert
      key={suspension.id}
      tone="warning"
      title={`Your account is suspended until ${formatDateTime(suspension.endsAt)}`}
    >
      You have {suspension.strikeCount} strikes that count. You can still finish a trip, cancel a booking and appeal a strike. An accepted appeal can end the
      suspension early.
    </Alert>
  ));
}

function DetailsForm({ user }: { user: SessionUser }) {
  const update = useUpdateUser(user.id);
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email ?? '');
  const isChanged = fullName.trim() !== user.fullName || email.trim().toLowerCase() !== (user.email ?? '');

  function submit(event: FormEvent) {
    event.preventDefault();
    update.mutate({ fullName: fullName.trim(), email: email.trim() || null });
  }

  return (
    <Card>
      <CardHeader title="Your details" description="Drivers and co-riders see only your first name and rating." />
      <CardBody>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Full name">
            <Input required maxLength={100} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <Field label="Email (optional)">
            <Input type="email" maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Phone number" hint="You log in with it, so it cannot be changed here.">
            <Input value={user.phone} disabled readOnly />
          </Field>
          <ErrorAlert error={update.error} title="Your details were not saved" />
          {update.isSuccess && !isChanged && <Alert tone="success">Saved.</Alert>}
          <Button type="submit" loading={update.isPending} disabled={!isChanged || !fullName.trim()}>
            Save
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function ContactForm({ contact }: { contact: EmergencyContact | null }) {
  const save = useSaveEmergencyContact();
  const [name, setName] = useState(contact?.name ?? '');
  const [phone, setPhone] = useState(contact?.phone ?? '');
  const [relation, setRelation] = useState(contact?.relation ?? '');
  const [phoneError, setPhoneError] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!isPhone(phone)) {
      setPhoneError('Enter a Bangladeshi mobile number, for example 01712 345678');
      return;
    }
    save.mutate({ name: name.trim(), phone: normalizePhone(phone), ...(relation.trim() ? { relation: relation.trim() } : {}) });
  }

  function remove() {
    save.mutate(null, {
      onSuccess: () => {
        setName('');
        setPhone('');
        setRelation('');
      },
    });
  }

  return (
    <Card>
      <CardHeader
        title="Emergency contact"
        description="When you press SOS, this person gets a text message with a link that shows where you are."
      />
      <CardBody>
        <form onSubmit={submit} className="space-y-4">
          {!contact && <Alert tone="warning">Nobody gets a text message when you press SOS until you add someone here.</Alert>}
          <Field label="Their name">
            <Input required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <PhoneField
            label="Their phone number"
            autoComplete="off"
            required
            value={phone}
            error={phoneError}
            onChange={(value) => {
              setPhone(value);
              setPhoneError(undefined);
            }}
          />
          <Field label="Who are they to you? (optional)">
            <Input maxLength={40} placeholder="Sister" value={relation} onChange={(e) => setRelation(e.target.value)} />
          </Field>
          <ErrorAlert error={save.error} title="Your emergency contact was not changed" />
          {save.isSuccess && save.data && <Alert tone="success">Saved.</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={save.isPending}>
              Save contact
            </Button>
            {contact && (
              <Button type="button" variant="secondary" disabled={save.isPending} onClick={remove}>
                Remove
              </Button>
            )}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

const GENDERS: ReadonlyArray<{ value: Gender; label: string }> = [
  { value: 'FEMALE', label: 'Woman' },
  { value: 'MALE', label: 'Man' },
  { value: 'OTHER', label: 'Other' },
];

/** Asked only while women-only sharing is switched on: the API does not collect it otherwise. */
function WomenOnly() {
  const gender = useGender();
  const save = useSaveGender();
  if (!gender.data?.women_only_sharing.available) return null;
  return (
    <Card>
      <CardHeader title="Women-only sharing" description="Women can share a ride with women only. Your answer is used for that and shown to nobody." />
      <CardBody className="space-y-4">
        <Segmented
          name="gender"
          value={gender.data.gender ?? ''}
          options={GENDERS.map((option) => ({ ...option, disabled: save.isPending }))}
          onChange={(value) => save.mutate(value as Gender)}
        />
        <ErrorAlert error={save.error} title="Your answer was not saved" />
        {gender.data.gender && (
          <Button variant="ghost" size="sm" disabled={save.isPending} onClick={() => save.mutate(null)}>
            Remove my answer
          </Button>
        )}
      </CardBody>
    </Card>
  );
}
