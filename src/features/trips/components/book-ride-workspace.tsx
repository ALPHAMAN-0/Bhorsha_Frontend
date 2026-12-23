'use client';

import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { PageSkeleton } from '@/components/ui/feedback';
import { useSession } from '@/features/identity/hooks';
import { useMyJoinRequests, useMyRides } from '../hooks';
import { isRideLiveForRider, remainingSeconds, type RideView } from '../types';
import { ActiveRidePanel } from './active-ride-panel';
import { BookConfirmFlow } from './book-confirm-flow';
import { DriverInviteBanner } from './driver-invite-banner';

/**
 * Coordinates the full rider journey on /rider:
 *   R2 Book -> R3 Confirm -> R4 Driver arriving -> R5 On the trip -> R8 Receipt
 * while surfacing incoming driver invites (R6 / R6b) on top when present.
 */
export function BookRideWorkspace() {
  const { data: user, isPending: sessionLoading } = useSession();
  const myRidesQuery = useMyRides(1, 10, true);
  const joinRequestsQuery = useMyJoinRequests(Boolean(user));

  const [trackedRideId, setTrackedRideId] = useState<number | null>(null);
  const [trackedInitial, setTrackedInitial] = useState<RideView | undefined>(undefined);
  const [dismissedInviteIds, setDismissedInviteIds] = useState<number[]>([]);

  if (sessionLoading || (myRidesQuery.isLoading && !myRidesQuery.data)) {
    return <PageSkeleton />;
  }

  const rides = myRidesQuery.data?.items ?? [];
  const liveRide = rides.find((r) => isRideLiveForRider(r, user?.id));

  // Keep tracking a just-booked or accepted ride so it transitions smoothly into R8 Receipt when finished.
  const activeId = trackedRideId ?? liveRide?.id ?? null;
  const activeInitial = trackedRideId
    ? rides.find((r) => r.id === trackedRideId) ?? trackedInitial
    : liveRide;

  const incomingInvites = (joinRequestsQuery.data ?? []).filter(
    (req) =>
      req.initiated_by === 'DRIVER' &&
      req.status === 'PENDING' &&
      remainingSeconds(req.expires_at) > 0 &&
      !dismissedInviteIds.includes(req.id),
  );

  return (
    <div className="space-y-6">
      {myRidesQuery.isError && (
        <ErrorAlert error={myRidesQuery.error} title="Could not load your rides" />
      )}

      {/* R6 / R6b Incoming Driver Invites */}
      {incomingInvites.map((invite) => (
        <DriverInviteBanner
          key={invite.id}
          invite={invite}
          onAccepted={(acceptedRideId) => {
            if (acceptedRideId) {
              setTrackedRideId(acceptedRideId);
              setTrackedInitial(undefined);
            }
          }}
          onDismiss={() => setDismissedInviteIds((prev) => [...prev, invite.id])}
        />
      ))}

      {activeId !== null ? (
        // R4 / R5 Active Ride (or R8 Receipt once finished)
        <ActiveRidePanel
          key={activeId}
          rideId={activeId}
          initialRide={activeInitial}
          viewerId={user?.id}
          onClear={() => {
            setTrackedRideId(null);
            setTrackedInitial(undefined);
            void myRidesQuery.refetch();
          }}
        />
      ) : (
        // R2 -> R3 Book & Confirm. A rider has one ride at a time: booking again would replace it.
        <BookConfirmFlow
          onBooked={(ride) => {
            setTrackedRideId(ride.id);
            setTrackedInitial(ride);
          }}
        />
      )}
    </div>
  );
}
