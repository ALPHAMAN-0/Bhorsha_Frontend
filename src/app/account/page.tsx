import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Profile, ProfileSkeleton } from '@/features/account/components/profile';
import { emergencyContactRead, genderRead, mySuspensionsRead } from '@/features/identity/reads';
import { Prefetch } from '@/lib/api/prefetch';

export const metadata: Metadata = { title: 'Your profile' };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Your profile" />
      <Suspense fallback={<ProfileSkeleton />}>
        <Prefetch reads={({ role }) => [emergencyContactRead, mySuspensionsRead, ...(role === 'RIDER' ? [genderRead] : [])]}>
          <Profile />
        </Prefetch>
      </Suspense>
    </>
  );
}
