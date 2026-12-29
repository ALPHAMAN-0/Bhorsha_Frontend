import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, messageOf } from '@/lib/api';
import { serverClock } from '@/lib/clock';
import { type Fix, watchPosition } from '@/lib/position';
import type { DriverProfile, Point } from '@/lib/types';
import { useInterval } from './useInterval';

/** How often the location is sent: more often on a trip, when riders follow it (README §10). */
export const IDLE_EVERY_MS = 10_000;
export const TRIP_EVERY_MS = 4_000;
/** The API takes one location a second. */
const AGAIN_MS = 1_100;

export interface Heartbeat {
  point: Point | null;
  gpsError: string | null;
  sendError: string | null;
  lastSentAt: Date | null;
}

interface Options {
  /** Online, or with a ride: the location goes to the API. */
  sending: boolean;
  onTrip: boolean;
  /** A page needs the location although it isn't being sent (reporting a flood, SOS). */
  wanted: boolean;
  /** A typed location instead of the GPS, for a demo on a laptop. */
  demoPoint: Point | null;
  send: (point: Point & { accuracyM?: number }) => Promise<DriverProfile>;
}

/** Follows the phone's GPS and sends the location to the API while the driver works. */
export function useHeartbeat({
  sending,
  onTrip,
  wanted,
  demoPoint,
  send,
}: Options): Heartbeat {
  const [gps, setGps] = useState<Fix | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [lastSentAt, setLastSentAt] = useState<Date | null>(null);
  const point = demoPoint ?? gps;
  const latest = useRef(point);

  useEffect(() => {
    latest.current = point;
  }, [point]);

  const lastBeat = useRef(0);
  /** With the screen off the interval below runs late, so there each new location brings its own. */
  const beatIfDue = useRef(() => {});

  const watching = (sending || wanted) && !demoPoint;
  useEffect(() => {
    if (!watching) {
      return;
    }
    return watchPosition({
      background: sending,
      onFix: (fix) => {
        latest.current = fix;
        setGps(fix);
        setGpsError(null);
        if (document.hidden) {
          beatIfDue.current();
        }
      },
      onError: setGpsError,
    });
  }, [watching, sending]);

  const again = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(again.current), []);

  const beat = useCallback(async () => {
    const current = latest.current;
    if (!current) {
      return;
    }
    clearTimeout(again.current);
    lastBeat.current = Date.now();
    try {
      const profile = await send(current);
      serverClock.sync(profile.lastLocationAt);
      setLastSentAt(new Date());
      setSendError(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        again.current = setTimeout(() => void beat(), AGAIN_MS); // the last one was a moment ago
      } else {
        setSendError(messageOf(error));
      }
    }
  }, [send]);

  const everyMs = onTrip ? TRIP_EVERY_MS : IDLE_EVERY_MS;
  useEffect(() => {
    beatIfDue.current = () => {
      if (sending && Date.now() - lastBeat.current >= everyMs) {
        void beat();
      }
    };
  }, [sending, everyMs, beat]);

  const hasPoint = point !== null;
  // Now, not at the next turn: after a ride the API offers the next one only to a driver it has
  // heard from since.
  useEffect(() => {
    if (sending && hasPoint) {
      void beat();
    }
  }, [sending, hasPoint, onTrip, demoPoint, beat]);
  useInterval(() => void beat(), sending ? everyMs : null);

  const shown = useMemo(
    () => point && { lat: point.lat, lng: point.lng },
    [point],
  );
  return {
    point: shown,
    gpsError: demoPoint ? null : gpsError,
    sendError: sending ? sendError : null,
    lastSentAt: sending ? lastSentAt : null,
  };
}
