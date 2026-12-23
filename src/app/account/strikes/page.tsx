import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { MyStrikes } from '@/features/account/components/my-strikes';

export const metadata: Metadata = { title: 'Strikes and appeals' };

export default function MyStrikesPage() {
  return (
    <>
      <PageHeader title="Strikes and appeals" />
      <MyStrikes />
    </>
  );
}
