export const ATTEMPT_STATUSES = ['OFFERED', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'WITHDRAWN'] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];

export type DispatchMode = 'SEQUENTIAL' | 'WAVE';

/** One offer of a ride to a driver (GET /dispatch/attempts). Times are ISO strings. */
export interface DispatchAttempt {
  id: number;
  rideId: number;
  driverId: number;
  driverName: string | null;
  round: number;
  sequence: number;
  mode: DispatchMode;
  status: AttemptStatus;
  distanceM: number | null;
  etaSeconds: number | null;
  offeredAt: string;
  expiresAt: string | null;
  respondedAt: string | null;
}

/** GET /dispatch/rides/:rideId */
export interface RideDispatch {
  rideId: number;
  rideStatus: string;
  dispatchStatus: string;
  startedAt: string | null;
  finishedAt: string | null;
  attempts: DispatchAttempt[];
}

export interface AttemptPage {
  items: DispatchAttempt[];
  /** Pass as `cursor` for the next (older) page; null on the last page. */
  nextCursor: string | null;
}
