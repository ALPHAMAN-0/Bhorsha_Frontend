import type { Metadata } from 'next';
import { ChooseRide } from '@/features/rider/components/choose-ride';

export const metadata: Metadata = { title: 'Choose your ride' };

export default function ChooseRidePage() {
  return <ChooseRide />;
}
