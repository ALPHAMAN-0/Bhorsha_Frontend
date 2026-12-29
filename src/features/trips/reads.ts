import type { Page, Query } from '@/lib/api/client';
import type { Read } from '@/lib/api/read';
import { tripKeys } from './keys';
import type { RideFilters, RideView } from './types';

/** For Support Officers and Admins, newest first. */
export const ridesRead = (filters: RideFilters): Read<Page<RideView>> => ({
  queryKey: tripKeys.allRides(filters),
  load: (api) => api.page('/rides', filters as Query),
});

/** For everyone on the ride, and for staff. */
export const rideRead = (id: number): Read<RideView> => ({
  queryKey: tripKeys.ride(id),
  load: (api) => api.get(`/rides/${id}`),
});
