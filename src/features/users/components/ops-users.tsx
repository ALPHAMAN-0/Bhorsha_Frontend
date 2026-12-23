'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/feedback';
import { Field, Input, Segmented } from '@/components/ui/field';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { PasswordField, PhoneField } from '@/features/identity/components/fields';
import { useCreateStaff, useUsers } from '@/features/identity/hooks';
import { type CreateStaffInput, PASSWORD_MIN } from '@/features/identity/types';
import { FilterBar, FilterNumber, FilterSelect, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { ROLE_LABEL, ROLES } from '@/lib/auth/roles';
import { formatDateTime } from '@/lib/format';
import { isPhone, normalizePhone } from '@/lib/phone';
import { parseUserFilters, USER_STATUSES, userFiltersToSearch } from '../filters';
import { UserStatusBadge } from './user-status-badge';

/** Every account (Admin). The API filters by role and status; it cannot search by name or phone. */
export function OpsUsers() {
  const router = useRouter();
  const [filters, change] = useUrlFilters(parseUserFilters, userFiltersToSearch);
  const users = useUsers(filters);
  const [creating, setCreating] = useState(false);
  return (
    <Card>
      <CardHeader
        title="All users"
        actions={
          <Button size="sm" onClick={() => setCreating(true)}>
            New staff account
          </Button>
        }
      />
      <FilterBar>
        <FilterSelect label="Role" any="Any role" value={filters.role} options={ROLES} names={ROLE_LABEL} onChange={(role) => change({ role })} />
        <FilterSelect label="Status" any="Any status" value={filters.status} options={USER_STATUSES} onChange={(status) => change({ status })} />
        <FilterNumber label="Open user number" value={undefined} onChange={(id) => id && router.push(`/ops/users/${id}`)} />
      </FilterBar>
      <ListState query={users} what="the users" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No users match" />}>
        {({ items, meta }) => (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Name</TH>
                  <TH>Status</TH>
                  <TH>Role</TH>
                  <TH>Phone</TH>
                  <TH>Email</TH>
                  <TH>Signed up</TH>
                </tr>
              </THead>
              <TBody>
                {items.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <TD>
                      <Link href={`/ops/users/${user.id}`} className="font-medium text-teal-800 underline underline-offset-2">
                        {user.fullName}
                      </Link>{' '}
                      <span className="text-xs text-slate-500">#{user.id}</span>
                    </TD>
                    <TD>
                      <UserStatusBadge user={user} />
                    </TD>
                    <TD>{ROLE_LABEL[user.role]}</TD>
                    <TD className="whitespace-nowrap">{user.phone}</TD>
                    <TD>{user.email ?? '—'}</TD>
                    <TD className="whitespace-nowrap">{formatDateTime(user.createdAt)}</TD>
                  </tr>
                ))}
              </TBody>
            </Table>
            <Pagination {...meta} onPage={(page) => change({ page })} />
          </>
        )}
      </ListState>
      {creating && <CreateStaff onClose={() => setCreating(false)} />}
    </Card>
  );
}

function CreateStaff({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const create = useCreateStaff();
  const [form, setForm] = useState<Required<CreateStaffInput>>({ fullName: '', phone: '', email: '', password: '', role: 'SUPPORT' });
  const set = (patch: Partial<typeof form>) => setForm((old) => ({ ...old, ...patch }));
  const ready = form.fullName.trim() && isPhone(form.phone) && form.password.length >= PASSWORD_MIN;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    const email = form.email.trim();
    create.mutate(
      { fullName: form.fullName.trim(), phone: normalizePhone(form.phone), password: form.password, role: form.role, ...(email ? { email } : {}) },
      { onSuccess: (user) => router.push(`/ops/users/${user.id}`) },
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="New staff account"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="create-staff" loading={create.isPending} disabled={!ready}>
            Create account
          </Button>
        </>
      }
    >
      <form id="create-staff" onSubmit={submit} autoComplete="off" className="space-y-4">
        <ErrorAlert error={create.error} title="The account was not created" />
        <Segmented
          name="staff-role"
          value={form.role}
          onChange={(role) => set({ role })}
          options={[
            { value: 'SUPPORT', label: ROLE_LABEL.SUPPORT },
            { value: 'ADMIN', label: ROLE_LABEL.ADMIN },
          ]}
        />
        <Field label="Full name">
          <Input required maxLength={100} value={form.fullName} onChange={(event) => set({ fullName: event.target.value })} />
        </Field>
        <PhoneField required autoComplete="off" value={form.phone} onChange={(phone) => set({ phone })} />
        <Field label="Email (optional)">
          <Input type="email" maxLength={254} value={form.email} onChange={(event) => set({ email: event.target.value })} />
        </Field>
        <PasswordField label="First password" isNew required value={form.password} onChange={(password) => set({ password })} />
        <p className="text-xs text-slate-500">Give them the password yourself. They can set their own with “Forgot password?” on the login page.</p>
      </form>
    </Dialog>
  );
}
