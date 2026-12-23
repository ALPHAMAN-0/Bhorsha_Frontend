import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { OpsTiles } from '@/features/ops/ops-tiles';

export const metadata: Metadata = { title: 'Ops console' };

export default function OpsHomePage() {
  return (
    <>
      <PageHeader title="Ops console" description="Tools for Support Officers and Admins." />
      <OpsTiles />
    </>
  );
}
