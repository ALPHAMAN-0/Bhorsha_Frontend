'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { ApiError } from '@/lib/api/errors';
import { currentPosition, withinMs, type LatLng } from '@/lib/geo';
import { sendRideSos, sendSos, type SosAlert } from './api';

/** An SOS waits this long for the phone's position. Then it goes out without one. */
export const POSITION_WAIT_MS = 3_000;

/** The ride is not (or no longer) theirs. */
const notTheirRide = (error: unknown): boolean => error instanceof ApiError && (error.status === 403 || error.status === 404);

/**
 * Sends an SOS, about a ride when `rideId` is given. Call `prepare` as soon as somebody may need it:
 * the position is then usually there when the SOS is sent.
 */
export function useSos(rideId?: number) {
  const early = useRef<Promise<LatLng | null>>(Promise.resolve(null));
  const sos = useMutation({
    mutationFn: async (): Promise<SosAlert> => {
      const position =
        (await withinMs(currentPosition(), POSITION_WAIT_MS)) ?? (await withinMs(early.current, 0)) ?? {};
      if (!rideId) return sendSos(position);
      try {
        return await sendRideSos(rideId, position);
      } catch (error) {
        // A wrong ride number must not stop a call for help.
        if (notTheirRide(error)) return sendSos(position);
        throw error;
      }
    },
  });
  const prepare = useCallback(() => {
    early.current = currentPosition();
  }, []);
  return { ...sos, prepare };
}
