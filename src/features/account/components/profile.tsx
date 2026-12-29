'use client';

import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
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
import { type EmergencyContact, type Gender, MAX, type SessionUser } from '@/features/identity/types';
import { formatDateTime } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { formatPhone, localPhone } from '@/lib/phone';

/** /account: who I am, who gets my SOS, and whether my account is paused. */
export function Profile() {
  const { data: user } = useSession();
  const contact = useEmergencyContact();
  return (
    <div className="max-w-2xl space-y-6">
      <Suspensions />
      {user ? <DetailsForm key={user.id} user={user} /> : <DetailsSkeleton />}
      <Password />
      {contact.isError ? (
        <ErrorAlert error={contact.error} title="Your emergency contact did not load" />
      ) : contact.isPending ? (
        <ContactSkeleton />
      ) : (
        <ContactForm contact={contact.data} />
      )}
      {user?.role === 'RIDER' && <WomenOnly />}
    </div>
  );
}

// As high as the cards that come in their place, so nothing moves then.
const DetailsSkeleton = () => <Skeleton className="h-114 w-full sm:h-109.5" />;
const ContactSkeleton = () => <Skeleton className="h-128 w-full sm:h-119.5" />;

/** The page while the server reads it. The part about the password is the same for everyone. */
export function ProfileSkeleton() {
  return (
    <div className="max-w-2xl space-y-6">
      <DetailsSkeleton />
      <Password />
      <ContactSkeleton />
    </div>
  );
}

/** Pauses in force (the API says suspensions); past ones are listed with the strikes. */
export function Suspensions() {
  const active = useMySuspensions().data?.filter((suspension) => suspension.active) ?? [];
  return active.map((suspension) => (
    <Alert
      key={suspension.id}
      tone="warning"
      title={`Your account is paused until ${formatDateTime(suspension.endsAt)}`}
    >
      You have {suspension.strikeCount} strikes that count. You can still finish a trip, cancel a booking and appeal a strike. An accepted appeal can end the
      pause early.
    </Alert>
  ));
}

function DetailsForm({ user }: { user: SessionUser }) {
  const update = useUpdateUser(user.id);
  const form = useForm(() => import('@/features/identity/forms').then((rules) => rules.profileForm), { fullName: user.fullName, email: user.email ?? '' });

  return (
    <Card>
      <CardHeader title="Your details" description="Drivers and co-riders see only your first name and rating." />
      <CardBody>
        <form
          className="space-y-4"
          {...form.sendTo(async ({ fullName, email }) => {
            const saved = await update.mutateAsync({ fullName, email: email ?? null });
            form.reset({ fullName: saved.fullName, email: saved.email ?? '' });
          })}
        >
          <Field label="Full name" error={form.problem('fullName')}>
            <Input required maxLength={MAX.fullName} autoComplete="name" {...form.text('fullName')} />
          </Field>
          <Field label="Email (optional)" error={form.problem('email')}>
            <Input type="email" maxLength={MAX.email} autoComplete="email" {...form.text('email')} />
          </Field>
          <Field label="Phone number" hint="You log in with it, so it cannot be changed here.">
            <Input value={formatPhone(user.phone)} disabled readOnly />
          </Field>
          <ErrorAlert error={form.error} title="Your details were not saved" />
          {form.sent && <Alert tone="success">Saved.</Alert>}
          <Button type="submit" loading={form.busy} disabled={!form.changed || form.sent}>
            Save
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

/** The password is changed with a code by SMS, so that a phone left open is not enough. */
function Password() {
  return (
    <Card>
      <CardHeader
        title="Password"
        description="To change it, we send a code to your phone. Every device is logged out then."
        actions={
          <ButtonLink href="/reset-password" variant="secondary" size="sm">
            Change password
          </ButtonLink>
        }
      />
    </Card>
  );
}

function ContactForm({ contact }: { contact: EmergencyContact | null }) {
  const save = useSaveEmergencyContact();
  const remove = useSaveEmergencyContact();
  const form = useForm(() => import('@/features/identity/forms').then((rules) => rules.contactForm), { name: contact?.name ?? '', phone: localPhone(contact?.phone ?? ''), relation: contact?.relation ?? '' });

  return (
    <Card>
      <CardHeader
        title="Emergency contact"
        description="When you press SOS, this person gets a text message with a link that shows where you are."
      />
      <CardBody>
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
