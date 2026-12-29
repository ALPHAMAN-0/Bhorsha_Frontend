'use client';

import { ArrowRight, Car, ReceiptText, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/table';
import { useHydrated } from '@/components/ui/use-hydrated';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { useSession } from '@/features/identity/hooks';
import { formatDateTime, formatKm, formatPoint, formatTk } from '@/lib/format';
import { useMyRides } from '../hooks';
import { CANCEL_TEXT, driverName, isRideLiveForRider, isTripOverForRider, mySeat, type RideView } from '../types';
import { TripReceiptCard } from './trip-receipt-card';

/**
 * /rider/rides view: paginated personal ride history (GET /rides/my), plus
 * full receipt & rating modal (R8) for completed rides.
 */
export function RideHistoryView() {
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data: user } = useSession();
  const ridesQuery = useMyRides(page, limit, false);
  // The SOS button in the header reads the same rides and may have them first.
  const hydrated = useHydrated();
  const [selectedRide, setSelectedRide] = useState<RideView | null>(null);

  const rides = hydrated ? ridesQuery.data : undefined;
  const items = rides?.items ?? [];
  const meta = rides?.meta ?? { page, limit, total: 0 };

  return (
    <>
      <Card>
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <span>Ride history</span>
              {rides && <Badge tone="gray">{meta.total} total</Badge>}
            </span>
          }
          description="Your booked and shared rides, newest first, with locked fares and receipts."
          actions={
            <Button variant="secondary" size="sm" onClick={() => void ridesQuery.refetch()}>
              <RefreshCw className="size-3.5" aria-hidden />
              Refresh
            </Button>
          }
        />

        <CardBody className="p-0">
          {!hydrated || ridesQuery.isLoading ? (
            <div className="p-5">
              <PageSkeleton />
            </div>
          ) : ridesQuery.isError ? (
            <div className="p-5">
              <ErrorAlert error={ridesQuery.error} title="Could not load your rides" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Car className="size-5" aria-hidden />}
              title="No rides yet"
              description="Book your first ride or join a driver going your way."
              action={
                <Link href="/rider" className={buttonClass('primary', 'sm')}>
                  Book a ride
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              }
            />
          ) : (
            <>
              <ul className="divide-y divide-slate-100">
                {items.map((ride) => {
                  const seat = mySeat(ride, user?.id);
                  const live = isRideLiveForRider(ride, user?.id);
                  const over = isTripOverForRider(ride, user?.id);
                  const originLabel = seat?.origin ?? (seat?.pickup ? formatPoint(seat.pickup) : 'Pickup');
                  const destLabel = seat?.destination ?? (seat?.drop ? formatPoint(seat.drop) : 'Drop-off');

                  return (
                    <li key={ride.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
                      <div className="min-w-0 flex-1 basis-64">
                        <p className="text-sm font-medium break-words text-slate-900">
                          {originLabel} <span className="text-slate-400">to</span> {destLabel}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDateTime(ride.created_at)} · {VEHICLE_LABEL[ride.vehicle_type]}
                          {ride.is_shared && ', shared'} · {formatKm(seat?.distance_km)} · #{ride.id}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <StatusBadge status={ride.status} />
                          {seat && seat.status !== 'CONFIRMED' && seat.status !== 'DROPPED' && seat.status !== ride.status && (
                            <StatusBadge status={seat.status} />
                          )}
                        </div>
                      </div>
                      <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
                        <span className="text-base font-semibold text-slate-900 tabular-nums">{formatTk(seat?.fare_bdt)}</span>
                        {live ? (
                          <Link href={`/rider/ride/${ride.id}`} className={buttonClass('primary', 'sm')}>
                            Track live
                          </Link>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={() => setSelectedRide(ride)}>
                            <ReceiptText className="size-3.5" aria-hidden />
                            {over ? 'Receipt & rate' : 'Details'}
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              <Pagination
                page={meta.page}
                limit={meta.limit}
                total={meta.total}
                onPage={(nextPage) => setPage(nextPage)}
              />
            </>
          )}
        </CardBody>
      </Card>

      {/* Receipt / Detail Dialog */}
      <Dialog
        open={Boolean(selectedRide)}
        onClose={() => setSelectedRide(null)}
        title={selectedRide ? `Ride #${selectedRide.id}` : ''}
        footer={
          <Button variant="secondary" onClick={() => setSelectedRide(null)}>
            Close
          </Button>
        }
      >
        {selectedRide &&
          (isTripOverForRider(selectedRide, user?.id) ? (
            <TripReceiptCard ride={selectedRide} viewerId={user?.id} />
          ) : (
            <DetailList
              items={[
                { label: 'Status', value: <StatusBadge status={selectedRide.status} /> },
                { label: 'Vehicle', value: VEHICLE_LABEL[selectedRide.vehicle_type] },
                {
                  label: 'Driver',
                  value: selectedRide.driver_id ? driverName(selectedRide) : 'None yet',
                },
                {
                  label: 'Why it ended',
                  value: selectedRide.cancel_reason ? CANCEL_TEXT[selectedRide.cancel_reason] : 'Your seat was cancelled.',
                },
                {
                  label: 'Created',
                  value: formatDateTime(selectedRide.created_at),
                },
              ]}
            />
          ))}
      </Dialog>
    </>
  );
}
