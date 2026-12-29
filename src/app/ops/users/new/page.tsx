import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { NewStaff } from '@/features/users/components/new-staff';

export const metadata: Metadata = { title: 'Add a staff account' };

/** Admin only (proxy.ts and the API). */
export default function NewStaffPage() {
  return (
    <>
      <PageHeader title="Add a staff account" description="They sign in with this phone number" back={{ href: '/ops/users', label: 'All users' }} />
      <NewStaff />
    </>
  );
}
