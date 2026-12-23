'use client';

import { useSession } from '@/features/identity/hooks';
import { useMyRides } from '@/features/trips/hooks';
import { isRideLiveForRider } from '@/features/trips/types';
import { SosButton } from './sos-button';

/** The SOS button of the rider app's header. During a ride it is about that ride, so the tracking link follows the vehicle. */
export function RiderSosButton() {
  const { data: user } = useSession();
  const rides = useMyRides(1, 10, false).data?.items ?? [];
  return <SosButton rideId={rides.find((ride) => isRideLiveForRider(ride, user?.id))?.id} />;
}
