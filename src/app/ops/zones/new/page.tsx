import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { NewZone } from '@/features/zones/components/new-zone';

export const metadata: Metadata = { title: 'New zone' };

export default function NewZonePage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="New zone" back={{ href: '/ops/zones', label: 'All zones' }} />
      <NewZone />
    </div>
  );
}
