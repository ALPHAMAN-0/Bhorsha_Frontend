import type { Metadata } from 'next';
import { RiderHome } from '@/features/rider/components/rider-home';

export const metadata: Metadata = { title: 'Book a ride' };

export default function RiderHomePage() {
  return <RiderHome />;
}
