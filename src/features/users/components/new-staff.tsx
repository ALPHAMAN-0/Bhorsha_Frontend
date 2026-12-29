'use client';

import { Check, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ChoiceCards, Field, FieldSet, Input } from '@/components/ui/field';
import { PasswordField, PhoneField } from '@/features/identity/components/fields';
import { useCreateStaff } from '@/features/identity/hooks';
import { MAX } from '@/features/identity/types';
import { useForm } from '@/lib/forms/use-form';

/** What each role may do in the API. The first three are for both. */
const CAN = ['See all rides and the audit log', 'Work on cases and SOS alerts', 'Give strikes and decide appeals'];
const ADMIN_ONLY = ['Approve drivers', 'Change fares', 'Add or close accounts'];

/** O15 (Admin): an account for a Support Officer or another Admin. */
export function NewStaff() {
  const router = useRouter();
  const create = useCreateStaff();
  const form = useForm(() => import('@/features/identity/forms').then((rules) => rules.staffForm), { fullName: '', phone: '', email: '', role: 'SUPPORT', password: '' });
  const admin = form.values.role === 'ADMIN';

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[4fr_3fr]">
      <Card>
        <CardBody>
          <form
            autoComplete="off"
            className="space-y-5"
            {...form.sendTo(async (input) => {
              const user = await create.mutateAsync(input);
              // Next keeps this page in memory: without this, the next new account would open with this password.
              form.reset();
              router.push(`/ops/users/${user.id}`);
            })}
          >
            <Field label="Full name" error={form.problem('fullName')}>
              <Input required maxLength={MAX.fullName} {...form.text('fullName')} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <PhoneField required autoComplete="off" {...form.text('phone')} error={form.problem('phone')} />
              <Field label="Email (optional)" error={form.problem('email')}>
                <Input type="email" maxLength={MAX.email} {...form.text('email')} />
              </Field>
            </div>
            <FieldSet label="Role">
              <ChoiceCards
                name="role"
                className="sm:grid-cols-2"
                value={form.values.role}
                onChange={(role) => form.set('role', role)}
                options={[
                  { value: 'SUPPORT', title: 'Support Officer', text: 'Cases, strikes, appeals and rides' },
                  { value: 'ADMIN', title: 'Admin', text: 'Everything, with drivers and fares' },
                ]}
              />
            </FieldSet>
            <PasswordField
              label="First password"
              isNew
              required
              hint="At least 8 letters and numbers. Ask them to change it after the first sign in."
              {...form.text('password')}
              error={form.problem('password')}
            />
            <ErrorAlert error={form.error} title="The account was not created" />
            <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
              <ButtonLink href="/ops/users" variant="secondary">
                Cancel
              </ButtonLink>
              <Button type="submit" loading={form.busy}>
                Create account
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={admin ? 'What an Admin can do' : 'What a Support Officer can do'} />
        <CardBody>
          <ul className="space-y-4 text-body">
            {CAN.map((text) => (
              <Right key={text} text={text} allowed />
            ))}
            {ADMIN_ONLY.map((text) => (
              <Right key={text} text={text} allowed={admin} />
            ))}
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}

function Right({ text, allowed }: { text: string; allowed: boolean }) {
  const Icon = allowed ? Check : X;
  return (
    <li className={allowed ? 'flex items-center gap-3 text-ink' : 'flex items-center gap-3 text-muted'}>
      <Icon className={allowed ? 'size-5 shrink-0 text-brand' : 'size-5 shrink-0 text-faint'} aria-hidden />
      <span>
        {!allowed && <span className="sr-only">Not allowed: </span>}
        {text}
      </span>
    </li>
  );
}
