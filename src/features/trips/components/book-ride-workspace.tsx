'use client';

import { Ban, Eye } from 'lucide-react';
import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageSkeleton } from '@/components/ui/feedback';
import { useSession } from '@/features/identity/hooks';
import { useCancelRide, useMyJoinRequests, useMyRides } from '../hooks';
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
  const cancelMutation = useCancelRide();

  const [trackedRideId, setTrackedRideId] = useState<number | null>(null);
  const [trackedInitial, setTrackedInitial] = useState<RideView | undefined>(undefined);
  const [dismissedInviteIds, setDismissedInviteIds] = useState<number[]>([]);
  const [showRebook, setShowRebook] = useState(false);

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

  const isWaitingForDriver = activeInitial?.status === 'REQUESTED';
  const showFullTracker =
    activeId !== null && (!isWaitingForDriver || trackedRideId === activeId);
  const showBookingFlow = activeId === null || isWaitingForDriver || showRebook;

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
              setShowRebook(false);
            }
          }}
          onDismiss={() => setDismissedInviteIds((prev) => [...prev, invite.id])}
        />
      ))}

      {/* Compact bar when a prior REQUESTED ride is still pending so booking stays at the top */}
      {activeId !== null && !showFullTracker && activeInitial && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-semibold text-slate-900">Ride #{activeInitial.id}</span>
            <StatusBadge status={activeInitial.status} />
            <span className="text-xs text-slate-600">Finding a driver near you…</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setTrackedRideId(activeInitial.id)}
            >
              <Eye className="size-3.5" aria-hidden />
              View tracker
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={cancelMutation.isPending}
              onClick={() =>
                cancelMutation.mutate(activeInitial.id, {
                  onSuccess: () => void myRidesQuery.refetch(),
                })
              }
            >
              <Ban className="size-3.5 text-rose-600" aria-hidden />
              Cancel ride
            </Button>
          </div>
        </div>
      )}

      {/* R4 / R5 Active Ride (or R8 Receipt once finished) */}
      {showFullTracker && activeId !== null && (
        <div className="space-y-3">
          <ActiveRidePanel
            rideId={activeId}
            initialRide={activeInitial}
            viewerId={user?.id}
            onClear={() => {
              setTrackedRideId(null);
              setTrackedInitial(undefined);
              setShowRebook(false);
              void myRidesQuery.refetch();
            }}
          />

          {!isWaitingForDriver && !showRebook && (
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => setShowRebook(true)}>
                Book another ride
              </Button>
            </div>
          )}
        </div>
      )}

      {/* R2 -> R3 Book & Confirm flow (visible on top unless actively in-trip or tracking just-booked ride) */}
      {showBookingFlow && (
        <BookConfirmFlow
          hasLiveRide={Boolean(liveRide)}
          liveRideId={liveRide?.id}
          onBooked={(ride) => {
            setTrackedRideId(ride.id);
            setTrackedInitial(ride);
            setShowRebook(false);
          }}
        />
      )}
    </div>
  );
}
