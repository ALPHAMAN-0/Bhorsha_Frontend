import type { Metadata } from 'next';
import { RiderDashboard } from '@/features/rider/components/rider-dashboard';

export const metadata: Metadata = { title: 'Your dashboard' };

export default function RiderDashboardPage() {
  return <RiderDashboard />;
}
