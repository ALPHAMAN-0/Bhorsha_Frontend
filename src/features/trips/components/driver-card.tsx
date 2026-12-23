import { Star } from 'lucide-react';
import type { LatLng } from '@/lib/geo';
import { distanceKm } from '@/lib/geo';
import { formatKm } from '@/lib/format';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { driverName, type RideView } from '../types';

/** Who is coming and in which vehicle, so the rider gets into the right one. */
export function DriverCard({ ride, driver, pickup }: { ride: RideView; driver?: LatLng | null; pickup?: LatLng }) {
  const waiting = ride.status === 'ACCEPTED';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900">
          {driverName(ride)}
          {ride.driver_rating != null && (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-600">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
              {ride.driver_rating.toFixed(1)}
              <span className="sr-only">out of 5</span>
            </span>
          )}
        </p>
        <p className="text-sm text-slate-600">
          {VEHICLE_LABEL[ride.vehicle_type]}
          {waiting && driver && pickup && ` · about ${formatKm(distanceKm(driver, pickup))} away`}
        </p>
      </div>
      {ride.vehicle_reg_no && (
        <p className="rounded-lg border-2 border-slate-900 bg-white px-3 py-1.5 text-center font-mono text-sm font-bold tracking-wide text-slate-900">
          <span className="sr-only">Number plate </span>
          {ride.vehicle_reg_no}
        </p>
      )}
    </div>
  );
}
