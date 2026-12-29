'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';
import { Field, Input, Segmented, Select } from '@/components/ui/field';
import { useSession, useUpdateUser } from '@/features/identity/hooks';
import { MAX, type User, userStatus } from '@/features/identity/types';
import { ConfirmDialog } from '@/features/ops/confirm-dialog';
import { DAY_MS } from '@/features/ops/dates';
import { useRead } from '@/lib/api/use-read';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { formatDate, formatDateTime } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { formatPhone } from '@/lib/phone';
import { assignableRoles, userChanges } from '../filters';
import { userRead } from '../reads';
import { UserStatusBadge } from './user-status-badge';
import { UserSuspensions } from './user-suspensions';

export const ALL_USERS = { href: '/ops/users', label: 'All users' };

/** One account (Admin). Your own status and role can only be changed by another Admin. */
export function OpsUser({ id }: { id: number }) {
  const { data: user, error, isPending } = useRead(userRead(id));
  const { data: me } = useSession();
  if (isPending) return <UserSkeleton />;
  if (error || !user) {
    return (
      <>
        <PageHeader title={`User #${id}`} back={ALL_USERS} />
        <ErrorAlert error={error} title="Could not load the user" />
      </>
    );
  }
  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {user.fullName} <UserStatusBadge user={user} />
          </span>
        }
        description={`${ROLE_LABEL[user.role]}, joined ${formatDate(user.createdAt)}`}
        back={ALL_USERS}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <Details key={user.id} user={user} myId={me?.id} />
        <Account user={user} own={me?.id === user.id} />
        <UserSuspensions userId={id} />
      </div>
    </>
  );
}

export function UserSkeleton() {
  return (
    <>
      <PageHeader title={<Skeleton className="h-8 w-56" />} description={<Skeleton className="h-4.5 w-40" />} back={ALL_USERS} />
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <Skeleton className="h-100 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    </>
  );
}

function Details({ user, myId }: { user: User; myId: number | undefined }) {
  const update = useUpdateUser(user.id);
  const form = useForm(() => import('@/features/identity/forms').then((rules) => rules.accountForm), { fullName: user.fullName, email: user.email ?? '', role: user.role });
  const roles = assignableRoles(user, myId);
  const joinsStaff = user.role === 'RIDER' && form.values.role !== 'RIDER';

  return (
    <Card>
      <CardHeader title="Details" />
      <CardBody>
        <form
          className="space-y-5"
          {...form.sendTo(async (checked) => {
            const changes = userChanges(user, checked);
            const saved = Object.keys(changes).length > 0 ? await update.mutateAsync(changes) : user;
            form.reset({ fullName: saved.fullName, email: saved.email ?? '', role: saved.role });
          })}
        >
          <Field label="Full name" error={form.problem('fullName')}>
            <Input required maxLength={MAX.fullName} {...form.text('fullName')} />
          </Field>
          <Field label="Email" hint="Empty takes it away." error={form.problem('email')}>
            <Input type="email" maxLength={MAX.email} {...form.text('email')} />
          </Field>
          {roles.length > 0 ? (
            <Field label="Role" error={form.problem('role')}>
              <Select {...form.text('role')}>
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABEL[role]}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <p className="text-note text-muted">
              {user.role === 'DRIVER' ? 'A driver account always stays a driver.' : 'This is you. Only another Admin can change your role or close your account.'}
            </p>
          )}
          {joinsStaff && <Alert tone="warning">They will see the cases, payments and rides of every user.</Alert>}
          <ErrorAlert error={form.error} title="Not saved" />
          {form.sent && <Alert tone="success">Saved.</Alert>}
          <Button type="submit" loading={form.busy} disabled={!form.changed || form.sent}>
            Save
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

type Action = 'pause' | 'unpause' | 'close' | 'reopen';

function Account({ user, own }: { user: User; own: boolean }) {
  const [action, setAction] = useState<Action | null>(null);
  const status = userStatus(user);
  const done = () => setAction(null);
  return (
    <Card>
      <CardHeader title="Account" />
      <CardBody className="space-y-5">
        <DetailList
          items={[
            { label: 'User number', value: `#${user.id}` },
            { label: 'Phone', value: formatPhone(user.phone) },
            { label: 'Joined', value: formatDate(user.createdAt) },
            ...(status === 'SUSPENDED' ? [{ label: 'Paused until', value: formatDateTime(user.suspendedUntil) }] : []),
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {user.role === 'DRIVER' && (
            <ButtonLink href={`/ops/drivers/${user.id}`} variant="soft" size="sm">
              Papers and approval
            </ButtonLink>
          )}
          <ButtonLink href={`/ops/strikes?userId=${user.id}`} variant="soft" size="sm">
            Strikes
          </ButtonLink>
        </div>
        {!own && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-5">
            {status === 'ACTIVE' && (
              <Button variant="secondary" size="sm" onClick={() => setAction('pause')}>
                Pause account
              </Button>
            )}
            {status === 'SUSPENDED' && (
              <Button variant="secondary" size="sm" onClick={() => setAction('unpause')}>
                End the pause
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => setAction(user.isActive ? 'close' : 'reopen')}>
              {user.isActive ? 'Close account' : 'Open account again'}
            </Button>
          </div>
        )}
      </CardBody>
      {action === 'pause' && <Pause user={user} onClose={done} />}
      {action && action !== 'pause' && <Confirm user={user} action={action} onClose={done} />}
    </Card>
  );
}

const CONFIRM = {
  unpause: {
    title: (name: string) => `End the pause of ${name}?`,
    action: 'End the pause',
    text: 'They can use the app again right away. Their strikes stay: take a strike back if it was wrong.',
    input: { suspendedUntil: null },
  },
  close: {
    title: (name: string) => `Close the account of ${name}?`,
    action: 'Close account',
    text: 'They are logged out everywhere and cannot log in. Nothing is deleted, and you can open the account again.',
    input: { isActive: false },
  },
  reopen: {
    title: (name: string) => `Open the account of ${name} again?`,
    action: 'Open again',
    text: 'They can log in again with the same phone number and password.',
    input: { isActive: true },
  },
} as const;

function Confirm({ user, action, onClose }: { user: User; action: keyof typeof CONFIRM; onClose: () => void }) {
  const update = useUpdateUser(user.id);
  const { title, action: label, text, input } = CONFIRM[action];
  return (
    <ConfirmDialog
      title={title(user.fullName)}
      action={label}
      danger={action === 'close'}
      pending={update.isPending}
      error={update.error}
      onClose={onClose}
      onConfirm={() => update.mutate(input, { onSuccess: onClose })}
    >
      <p>{text}</p>
    </ConfirmDialog>
  );
}

const DAYS = [1, 3, 7, 30].map((days) => ({ value: String(days), label: days === 1 ? '1 day' : `${days} days` }));

function Pause({ user, onClose }: { user: User; onClose: () => void }) {
  const update = useUpdateUser(user.id);
  const [days, setDays] = useState('7');
  return (
    <ConfirmDialog
      title={`Pause the account of ${user.fullName}?`}
      action={`Pause for ${days} ${days === '1' ? 'day' : 'days'}`}
      danger
      pending={update.isPending}
      error={update.error}
      onClose={onClose}
      onConfirm={() => update.mutate({ suspendedUntil: new Date(Date.now() + Number(days) * DAY_MS).toISOString() }, { onSuccess: onClose })}
    >
      <p>They can still log in, finish a trip in progress and see their data, but not start anything new.</p>
      <Segmented name="pause-days" label="For how long" value={days} onChange={setDays} options={DAYS} />
      <Alert tone="info">Tell them why: this kind of pause has no reason in the app. For misconduct, give a strike from the case instead.</Alert>
    </ConfirmDialog>
  );
}
