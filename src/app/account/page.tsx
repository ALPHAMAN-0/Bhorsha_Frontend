import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { Profile } from '@/features/account/components/profile';

export const metadata: Metadata = { title: 'Your profile' };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Your profile" />
      <Profile />
    </>
  );
}
