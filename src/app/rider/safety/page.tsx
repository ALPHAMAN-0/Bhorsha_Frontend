import type { Metadata } from 'next';
import { RiderSafety } from '@/features/rider/components/rider-safety';

export const metadata: Metadata = { title: 'Safety' };

export default function RiderSafetyPage() {
  return <RiderSafety />;
}
