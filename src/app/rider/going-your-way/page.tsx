import type { Metadata } from 'next';
import { RidesGoingYourWay } from '@/features/rider/components/going-your-way';

export const metadata: Metadata = { title: 'Rides going your way' };

export default function RidesGoingYourWayPage() {
  return <RidesGoingYourWay />;
}
