'use client';

import { AlertTriangle, Check, Clock, Users, X } from 'lucide-react';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ApiError } from '@/lib/api/errors';
import { formatKm, formatPoint, formatTk } from '@/lib/format';
import { clock, useSecondsUntil } from '@/lib/use-seconds-until';
import { useRespondJoinRequest } from '../hooks';
import { driverName, type JoinRequestView, remainingSeconds } from '../types';

/**
 * R6 · Driver invite & R6b · Seat taken.
 * Shows an incoming driver-to-rider shared-seat invitation with a live countdown
 * timer, locked fare, and atomic accept/decline actions. When the API refuses the
 * seat (HTTP 409: another rider won the last one, mostly), it says so instead.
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
  const secondsLeft = useSecondsUntil(invite.expires_at);
  const [totalSeconds] = useState(() => Math.max(12, remainingSeconds(invite.expires_at), 60));
  const [refused, setRefused] = useState<ApiError | null>(null);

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
            setRefused(err);
          }
        },
      },
    );
  }

  // R6b · Seat taken, or another reason the API refuses the seat (409)
  if (refused) {
    const taken = /seat no longer available/i.test(refused.message);
    return (
      <Card className="border-amber-300 bg-amber-50/40">
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <AlertTriangle className="size-5 text-amber-600" aria-hidden />
              <span>{taken ? 'That seat was just taken' : 'This seat can no longer be accepted'}</span>
            </span>
          }
          description={`${taken ? 'Another rider was a moment faster' : refused.message}. Nothing was booked, and you weren't charged.`}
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
              <span className="font-mono tabular-nums">Driver invite · Answer in {clock(secondsLeft)}</span>
            </Badge>
            <span className="text-base font-semibold text-slate-900">
              {driverName(invite)} is going your way
            </span>
          </span>
        }
        description={
          <>
            {invite.driver_rating != null && `${invite.driver_rating.toFixed(1)} ★ · `}
            They can pick you up along their route with a locked shared fare.
          </>
        }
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
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button
              variant="secondary"
              size="md"
              className="grow sm:grow-0"
              disabled={respond.isPending}
              onClick={() => handleAnswer(false)}
            >
              <X className="size-4" aria-hidden />
              Decline
            </Button>
            <Button
              variant="primary"
              size="md"
              className="grow sm:grow-0"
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
