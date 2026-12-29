import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { RiderSafety } from '@/features/rider/components/rider-safety';

export const metadata: Metadata = { title: 'Safety' };

export default function RiderSafetyPage() {
  return (
    <AppShell area="rider">
      <RiderSafety />
    </AppShell>
  );
}
