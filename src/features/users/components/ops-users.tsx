'use client';

import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { FilterChips, FilterNumber, FilterSelect, ListState, Toolbar } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { useReadPage } from '@/lib/api/use-read';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { formatDate } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { parseUserFilters, STATUS_NAME, USER_STATUSES, userFiltersToSearch } from '../filters';
import { usersRead } from '../reads';
import { UserStatusBadge } from './user-status-badge';

const ROLE_CHIPS = [
  { value: 'RIDER', label: 'Riders' },
  { value: 'DRIVER', label: 'Drivers' },
  { value: 'SUPPORT', label: 'Support Officers' },
  { value: 'ADMIN', label: 'Admins' },
] as const;

/** Every account (O14, Admin). The API filters by role and status; it cannot search by name or phone. */
export function OpsUsers() {
  const router = useRouter();
  const [filters, change] = useUrlFilters(parseUserFilters, userFiltersToSearch);
  const users = useReadPage(usersRead(filters));
  return (
    <>
      <Toolbar>
        <FilterChips label="Role" all="All" value={filters.role} options={ROLE_CHIPS} onChange={(role) => change({ role })} />
        <FilterSelect label="Status" any="Any status" value={filters.status} options={USER_STATUSES} names={STATUS_NAME} onChange={(status) => change({ status })} />
        <FilterNumber label="Open user number" value={undefined} onChange={(id) => id && router.push(`/ops/users/${id}`)} />
      </Toolbar>
      <Card>
        <ListState query={users} what="the users" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No users match" />}>
          {({ items, meta }) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>Name</TH>
                    <TH>Phone</TH>
                    <TH>Role</TH>
                    <TH>Joined</TH>
                    <TH>Status</TH>
                    <TH>
                      <span className="sr-only">Manage</span>
                    </TH>
                  </tr>
                </THead>
                <TBody>
                  {items.map((user) => (
                    <tr key={user.id}>
                      <TD>
                        <span className="block text-sm font-semibold">{user.fullName}</span>
                        <span className="block text-muted">{user.email ?? 'No email'}</span>
                      </TD>
                      <TD>{formatPhone(user.phone)}</TD>
                      <TD>{ROLE_LABEL[user.role]}</TD>
                      <TD>{formatDate(user.createdAt)}</TD>
                      <TD>
                        <UserStatusBadge user={user} />
                      </TD>
                      <TD className="text-right">
                        <TextLink href={`/ops/users/${user.id}`} aria-label={`Manage ${user.fullName}`}>
                          Manage
                        </TextLink>
                      </TD>
                    </tr>
                  ))}
                </TBody>
              </Table>
              <Pagination {...meta} what="people" onPage={(page) => change({ page })} />
            </>
          )}
        </ListState>
      </Card>
    </>
  );
}
