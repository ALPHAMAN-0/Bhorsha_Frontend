'use client';

import { type FormEvent, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/feedback';
import { Field, Input, Segmented, Select } from '@/components/ui/field';
import { useSession, useUpdateUser, useUser } from '@/features/identity/hooks';
import { type User, userStatus } from '@/features/identity/types';
import { ConfirmDialog } from '@/features/ops/confirm-dialog';
import { DAY_MS } from '@/features/ops/dates';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { formatDateTime } from '@/lib/format';
import { nasrinAppUrl } from '@/lib/nasrin-app';
import { assignableRoles, userChanges } from '../filters';
import { UserStatusBadge } from './user-status-badge';
import { UserSuspensions } from './user-suspensions';

type Action = 'edit' | 'suspend' | 'unsuspend' | 'deactivate' | 'reactivate';

/** One account (Admin). Your own status and role can only be changed by another Admin. */
export function OpsUser({ id }: { id: number }) {
  const { data: user, error, isPending } = useUser(id);
  if (isPending) return <Skeleton className="h-64 w-full" />;
  if (error || !user) return <ErrorAlert error={error} title="Could not load the user" />;
  return (
    <div className="space-y-6">
      <Account user={user} />
      <UserSuspensions userId={id} />
    </div>
  );
}

function Account({ user }: { user: User }) {
  const { data: me } = useSession();
  const [action, setAction] = useState<Action | null>(null);
  const status = userStatus(user);
  const own = me?.id === user.id;
  const close = () => setAction(null);

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {user.fullName} <UserStatusBadge user={user} />
          </span>
        }
        description={own ? 'This is you. Only another Admin can change your role or status.' : undefined}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setAction('edit')}>
              Edit
            </Button>
            {!own && status === 'ACTIVE' && (
              <Button variant="secondary" size="sm" onClick={() => setAction('suspend')}>
                Suspend
              </Button>
            )}
            {!own && status === 'SUSPENDED' && (
              <Button variant="secondary" size="sm" onClick={() => setAction('unsuspend')}>
                End suspension
              </Button>
            )}
            {!own && (
              <Button variant="secondary" size="sm" onClick={() => setAction(user.isActive ? 'deactivate' : 'reactivate')}>
                {user.isActive ? 'Deactivate' : 'Reactivate'}
              </Button>
            )}
          </>
        }
      />
      <CardBody className="space-y-5">
        <DetailList
          items={[
            { label: 'Role', value: ROLE_LABEL[user.role] },
            { label: 'User number', value: `#${user.id}` },
            { label: 'Phone', value: user.phone },
            { label: 'Email', value: user.email ?? '—' },
            { label: 'Suspended until', value: status === 'SUSPENDED' ? formatDateTime(user.suspendedUntil) : 'Not suspended' },
            { label: 'Signed up', value: formatDateTime(user.createdAt) },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {user.role === 'DRIVER' && (
            <ButtonLink href={`/ops/drivers/${user.id}`} variant="secondary" size="sm">
              Papers and verification
            </ButtonLink>
          )}
          <ButtonLink href={nasrinAppUrl(`/ops/strikes?userId=${user.id}`)} variant="secondary" size="sm" target="_blank" rel="noreferrer">
            Strikes
          </ButtonLink>
        </div>
      </CardBody>
      {action === 'edit' && <EditUser user={user} myId={me?.id} onClose={close} />}
      {action === 'suspend' && <Suspend user={user} onClose={close} />}
      {(action === 'unsuspend' || action === 'deactivate' || action === 'reactivate') && <Confirm user={user} action={action} onClose={close} />}
    </Card>
  );
}

const CONFIRM = {
  unsuspend: {
    title: (name: string) => `End the suspension of ${name}?`,
    action: 'End suspension',
    text: 'They can use the app again right away. Their strikes stay: revoke a strike if it was wrong.',
    input: { suspendedUntil: null },
  },
  deactivate: {
    title: (name: string) => `Deactivate ${name}?`,
    action: 'Deactivate',
    text: 'They are logged out everywhere and cannot log in. Nothing is deleted, and you can reactivate the account.',
    input: { isActive: false },
  },
  reactivate: {
    title: (name: string) => `Reactivate ${name}?`,
    action: 'Reactivate',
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
      danger={action === 'deactivate'}
      pending={update.isPending}
      error={update.error}
      onClose={onClose}
      onConfirm={() => update.mutate(input, { onSuccess: onClose })}
    >
      <p>{text}</p>
    </ConfirmDialog>
  );
}

const DAYS = [1, 3, 7, 30] as const;

function Suspend({ user, onClose }: { user: User; onClose: () => void }) {
  const update = useUpdateUser(user.id);
  const [days, setDays] = useState('7');
  return (
    <ConfirmDialog
      title={`Suspend ${user.fullName}?`}
      action={`Suspend for ${days} ${days === '1' ? 'day' : 'days'}`}
      danger
      pending={update.isPending}
      error={update.error}
      onClose={onClose}
      onConfirm={() => update.mutate({ suspendedUntil: new Date(Date.now() + Number(days) * DAY_MS).toISOString() }, { onSuccess: onClose })}
    >
      <p>They can still log in, finish a trip in progress and see their data, but not start anything new.</p>
      <Segmented
        name="suspend-days"
        value={days}
        onChange={setDays}
        options={DAYS.map((n) => ({ value: String(n), label: n === 1 ? '1 day' : `${n} days` }))}
      />
      <Alert tone="info">Tell them why: this kind of suspension has no reason in the app. For misconduct, issue a strike from the case instead.</Alert>
    </ConfirmDialog>
  );
}

function EditUser({ user, myId, onClose }: { user: User; myId: number | undefined; onClose: () => void }) {
  const update = useUpdateUser(user.id);
  const [form, setForm] = useState({ fullName: user.fullName, email: user.email ?? '', role: user.role });
  const roles = assignableRoles(user, myId);
  const changes = userChanges(user, form);
  const joinsStaff = (changes.role === 'ADMIN' || changes.role === 'SUPPORT') && user.role === 'RIDER';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate(changes, { onSuccess: onClose });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Edit ${user.fullName}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={update.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="edit-user" loading={update.isPending} disabled={!form.fullName.trim() || Object.keys(changes).length === 0}>
            Save
          </Button>
        </>
      }
    >
      <form id="edit-user" onSubmit={submit} className="space-y-4">
        <ErrorAlert error={update.error} title="Not saved" />
        <Field label="Full name">
          <Input required maxLength={100} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
        </Field>
        <Field label="Email" hint="Empty removes it.">
          <Input type="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        </Field>
        {roles.length > 0 ? (
          <Field label="Role">
            <Select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as User['role'] })}>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          user.role === 'DRIVER' && <p className="text-xs text-slate-500">A driver account always stays a driver.</p>
        )}
        {joinsStaff && <Alert tone="warning">They will see the cases, payments and rides of every user.</Alert>}
      </form>
    </Dialog>
  );
}
