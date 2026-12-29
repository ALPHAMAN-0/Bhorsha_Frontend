import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { type PassengerView, RIDE_STATUSES, type RideFilters, type RideView } from './types';

export const RIDE_PAGE_SIZE = 20;

export function parseRideFilters(params: ParamSource): RideFilters {
  return {
    page: positiveInt(params.get('page')) ?? 1,
    limit: RIDE_PAGE_SIZE,
    status: oneOf(params.get('status'), RIDE_STATUSES),
  };
}

export function rideFiltersToSearch({ status, page }: RideFilters): string {
  return toSearch({ status, page: page === 1 ? undefined : page });
}

/** The seats that were not given back: a cancelled seat and one whose rider did not come pay no fare. */
export const seatsThatCount = (ride: RideView): PassengerView[] => ride.passengers.filter(({ status }) => status !== 'CANCELLED' && status !== 'NO_SHOW');

/** What the riders of a ride pay together, in Tk. Null when nobody pays. */
export function ridersPay(ride: RideView): number | null {
  const seats = seatsThatCount(ride);
  return seats.length > 0 ? Math.round(seats.reduce((sum, seat) => sum + (seat.fare_bdt ?? 0), 0) * 100) / 100 : null;
}
