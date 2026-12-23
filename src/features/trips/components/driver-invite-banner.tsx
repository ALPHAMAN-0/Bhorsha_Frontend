'use client';

import { AlertTriangle, Check, Clock, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ApiError } from '@/lib/api/errors';
import { formatKm, formatPoint, formatTk } from '@/lib/format';
import { useRespondJoinRequest } from '../hooks';
import { type JoinRequestView, remainingSeconds } from '../types';

/**
 * R6 · Driver invite & R6b · Seat taken (409).
 * Shows an incoming driver-to-rider shared-seat invitation with a live countdown
 * timer, locked fare, and atomic accept/decline actions. When another rider wins
 * the last seat first (HTTP 409), swaps cleanly into the R6b state.
 */
export function DriverInviteBanner({
  invite,
  onAccepted,
  onDismiss,
}: {
  invite: JoinRequestView;
  onAccepted?: (rideId: number | null) => void;
  onDismiss?: () => void;
}) {
  const respond = useRespondJoinRequest();
  const [secondsLeft, setSecondsLeft] = useState(() => remainingSeconds(invite.expires_at));
  const [totalSeconds] = useState(() => Math.max(12, remainingSeconds(invite.expires_at), 60));
  const [seatTakenState, setSeatTakenState] = useState<{ inviteId: number; error: ApiError } | null>(null);
  const seatTakenError = seatTakenState?.inviteId === invite.id ? seatTakenState.error : null;

  useEffect(() => {
    const sync = () => setSecondsLeft(remainingSeconds(invite.expires_at));
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, [invite.expires_at]);

  function handleAnswer(accept: boolean) {
    respond.mutate(
      { id: invite.id, accept },
      {
        onSuccess: (res) => {
          if (accept && onAccepted) {
            onAccepted(res.ride_id);
          }
        },
        onError: (err) => {
          if (accept && err instanceof ApiError && err.status === 409) {
            setSeatTakenState({ inviteId: invite.id, error: err });
          }
        },
      },
    );
  }

  // R6b · Seat taken (409)
  if (seatTakenError) {
    return (
      <Card className="border-amber-300 bg-amber-50/40">
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <AlertTriangle className="size-5 text-amber-600" aria-hidden />
              <span>That seat was just taken</span>
              <Badge tone="amber">409 · {seatTakenError.message}</Badge>
            </span>
          }
          description="Another rider accepted the last seat a moment before you. Nothing was booked, and you weren't charged."
          actions={
            onDismiss && (
              <Button variant="secondary" size="sm" onClick={onDismiss}>
                Dismiss
              </Button>
            )
          }
        />
        <CardBody className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-4 py-3 text-sm">
            <div>
              <p className="font-medium text-slate-900">Your shared trip request stays intact</p>
              <p className="text-xs text-slate-500">
                {formatPoint(invite.pickup)} → {formatPoint(invite.drop)} · {invite.seats}{' '}
                {invite.seats === 1 ? 'seat' : 'seats'} · {formatTk(invite.quoted_fare_bdt)}
              </p>
            </div>
            <Badge tone="teal">Drivers can still invite you</Badge>
          </div>
          {seatTakenError.requestId && (
            <p className="font-mono text-xs text-slate-500">Request id {seatTakenError.requestId}</p>
          )}
        </CardBody>
      </Card>
    );
  }

  // Expired on client countdown while awaiting next poll
  if (secondsLeft <= 0) {
    return (
      <Alert tone="info" title="Driver invite expired">
        No answer before the timer ended counts as a decline. Declining is never held against you.
      </Alert>
    );
  }

  const pct = Math.min(100, Math.round((secondsLeft / totalSeconds) * 100));

  return (
    <Card className="border-teal-300 bg-teal-50/40 shadow-sm">
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone="teal">
              <Clock className="size-3" aria-hidden />
              <span className="font-mono tabular-nums">Driver invite · Answer in {secondsLeft} s</span>
            </Badge>
            <span className="text-base font-semibold text-slate-900">
              Driver #{invite.driver_id} is going your way
            </span>
          </span>
        }
        description="They can pick you up along their route with a locked shared fare."
        actions={
          <span className="font-mono text-xl font-semibold text-teal-900 tabular-nums">
            {formatTk(invite.quoted_fare_bdt)}
          </span>
        }
      />

      <CardBody className="space-y-4">
        {/* Countdown progress bar (no complex motion under prefers-reduced-motion) */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-teal-100" aria-hidden>
          <div
            className="h-full bg-teal-700 transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
            style={{ width: `${pct}%` }}
          />
        </div>

        {respond.isError && <ErrorAlert error={respond.error} title="Could not respond to invite" />}

        <div className="grid gap-3 rounded-xl border border-teal-200/80 bg-white p-4 text-sm sm:grid-cols-3">
          <div>
            <span className="block text-xs font-medium text-slate-500 uppercase">Trip distance</span>
            <span className="mt-0.5 block font-medium text-slate-900">{formatKm(invite.distance_km)}</span>
            <span className="text-xs text-slate-500">
              {formatPoint(invite.pickup)} → {formatPoint(invite.drop)}
            </span>
          </div>
          <div>
            <span className="block text-xs font-medium text-slate-500 uppercase">Seats offered</span>
            <span className="mt-0.5 inline-flex items-center gap-1 font-medium text-slate-900">
              <Users className="size-4 text-teal-700" aria-hidden />
              {invite.seats} {invite.seats === 1 ? 'seat' : 'seats'}
            </span>
          </div>
          <div>
            <span className="block text-xs font-medium text-slate-500 uppercase">Locked fare &amp; cap</span>
            <span className="mt-0.5 block font-semibold text-teal-900">
              {formatTk(invite.quoted_fare_bdt)}
            </span>
            <span className="text-xs text-slate-500">BRTA cap {formatTk(invite.ceiling_bdt)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            No answer in time counts as a decline. Declining is never held against you.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              disabled={respond.isPending}
              onClick={() => handleAnswer(false)}
            >
              <X className="size-4" aria-hidden />
              Decline
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={respond.isPending}
              onClick={() => handleAnswer(true)}
            >
              <Check className="size-4" aria-hidden />
              Accept seat · {formatTk(invite.quoted_fare_bdt)}
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
