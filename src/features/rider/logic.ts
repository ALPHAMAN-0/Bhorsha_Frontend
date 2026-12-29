import { mySeat, type RideStatus, type RideView } from '@/features/trips/types';

export interface MonthBucket {
  key: string;
  label: string;
  rides: number;
  spending: number;
}

export interface RiderDashboardStats {
  totalRides: number;
  completedRides: number;
  sharedRides: number;
  totalSpending: number;
  averageFare: number;
  months: MonthBucket[];
}

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}

/** Aggregates only fields returned by GET /rides/my. No sample data is added. */
export function aggregateRiderDashboard(
  rides: RideView[],
  viewerId?: number,
  now = new Date(),
  monthCount = 6,
): RiderDashboardStats {
  const months: MonthBucket[] = [];
  for (let offset = monthCount - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const key = monthKey(date);
    months.push({ key, label: monthLabel(key), rides: 0, spending: 0 });
  }
  const byKey = new Map(months.map((month) => [month.key, month]));

  let completedRides = 0;
  let sharedRides = 0;
  let totalSpending = 0;

  for (const ride of rides) {
    if (ride.is_shared) sharedRides += 1;
    const seat = mySeat(ride, viewerId);
    const finished = ride.status === 'COMPLETED' || (ride.status !== 'CANCELLED' && seat?.status === 'DROPPED');
    const fare = finished ? (seat?.fare_bdt ?? 0) : 0;
    if (finished) {
      completedRides += 1;
      totalSpending += fare;
    }
    const when = new Date(ride.completed_at ?? ride.created_at);
    if (!Number.isNaN(when.getTime())) {
      const bucket = byKey.get(monthKey(when));
      if (bucket) {
        bucket.rides += 1;
        bucket.spending += fare;
      }
    }
  }

  return {
    totalRides: rides.length,
    completedRides,
    sharedRides,
    totalSpending,
    averageFare: completedRides > 0 ? totalSpending / completedRides : 0,
    months,
  };
}

export type OpsRideFilter = 'ALL' | 'LOOKING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'TODAY';

export function opsStatusForFilter(filter: OpsRideFilter): RideStatus | undefined {
  if (filter === 'LOOKING') return 'REQUESTED';
  if (filter === 'IN_PROGRESS') return 'IN_PROGRESS';
  if (filter === 'COMPLETED') return 'COMPLETED';
  if (filter === 'CANCELLED') return 'CANCELLED';
  return undefined;
}

export function rideMatchesOpsSearch(ride: RideView, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  const seat = ride.passengers[0];
  const haystack = [
    String(ride.id),
    ride.status,
    ride.vehicle_type,
    ride.is_shared ? 'shared' : 'solo',
    ride.driver_id ? String(ride.driver_id) : '',
    seat?.rider_id ? String(seat.rider_id) : '',
    seat?.origin ?? '',
    seat?.destination ?? '',
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(needle);
}

export function filterOpsRides(rides: RideView[], filter: OpsRideFilter, search: string, now = new Date()): RideView[] {
  return rides.filter((ride) => {
    if (filter === 'TODAY') {
      const created = new Date(ride.created_at);
      const sameDay =
        created.getUTCFullYear() === now.getUTCFullYear() &&
        created.getUTCMonth() === now.getUTCMonth() &&
        created.getUTCDate() === now.getUTCDate();
      if (!sameDay) return false;
    }
    return rideMatchesOpsSearch(ride, search);
  });
}

export function paginationLabel(page: number, limit: number, total: number, visible: number): string {
  if (total === 0 || visible === 0) return `0 of ${total} rides`;
  const start = (page - 1) * limit + 1;
  const end = Math.min(total, start + visible - 1);
  return `${start} to ${end} of ${total} rides`;
}
