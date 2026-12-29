import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import { RiderHome } from '@/features/rider/components/rider-home';

export const metadata: Metadata = { title: 'Home' };

export default function RiderHomePage() {
  return (
    <AppShell area="rider">
      <RiderHome />
    </AppShell>
  );
}
