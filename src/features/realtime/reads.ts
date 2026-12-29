import type { RideStatus, RideView } from '@/features/trips/types';
import type { Read } from '@/lib/api/read';
import type { OpsLiveSnapshot } from './types';

/** Who is online and which rides are not over (Support and Admin). The API lists at most LIVE_MAX of each. */
export const opsLiveRead: Read<OpsLiveSnapshot> = {
  queryKey: ['ops', 'live'],
  load: (api) => api.get('/ops/live'),
};
export const LIVE_MAX = 1000;

/**
 * The rides that wait for a driver, with the place where the rider stands: the snapshot does not have
 * it. `rideIds` are those of the snapshot, so another ride that waits reads this again.
 */
export const waitingRidesRead = (rideIds: number[]): Read<RideView[]> => ({
  queryKey: ['rides', 'waiting', rideIds],
  load: async (api) => {
    const newest = (status: RideStatus) => api.page<RideView>('/rides', { status, limit: 50 });
    const pages = await Promise.all([newest('REQUESTED'), newest('OFFERING')]);
    return pages.flatMap(({ items }) => items);
  },
});
