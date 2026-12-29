'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useSession } from '@/features/identity/hooks';
import { useMyJoinRequests } from '../hooks';
import { openInvites } from '../types';
import { DriverInviteBanner } from './driver-invite-banner';

/** Drivers who offer this rider a seat right now. An invite lives for seconds, so it shows on every page where a rider looks for a ride. */
export function DriverInvites() {
  const router = useRouter();
  const { data: user } = useSession();
  const requests = useMyJoinRequests(Boolean(user));
  const [dismissed, setDismissed] = useState<number[]>([]);

  return openInvites(requests.data, dismissed).map((invite) => (
    <DriverInviteBanner
      key={invite.id}
      invite={invite}
      onAccepted={(rideId) => router.push(rideId ? `/rider/ride/${rideId}` : '/rider/rides')}
      onDismiss={() => setDismissed((known) => [...known, invite.id])}
    />
  ));
}
