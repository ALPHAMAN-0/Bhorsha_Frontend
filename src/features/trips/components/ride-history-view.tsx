'use client';

import { ArrowRight, Car, ReceiptText, RefreshCw, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useSession } from '@/features/identity/hooks';
import { formatDateTime, formatKm, formatPoint, formatTk } from '@/lib/format';
import { useMyRides } from '../hooks';
import { isRideLiveForRider, isTripOverForRider, mySeat, type RideView } from '../types';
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
  const [selectedRide, setSelectedRide] = useState<RideView | null>(null);

  const items = ridesQuery.data?.items ?? [];
  const meta = ridesQuery.data?.meta ?? { page, limit, total: items.length };

  return (
    <>
      <Card>
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <span>Ride history</span>
              <Badge tone="gray">{meta.total} total</Badge>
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
          {ridesQuery.isLoading ? (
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
              <Table>
                <THead>
                  <tr>
                    <TH>Ride</TH>
                    <TH>Route</TH>
                    <TH>Vehicle</TH>
                    <TH>Fare</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Action</TH>
                  </tr>
                </THead>
                <TBody>
                  {items.map((ride) => {
                    const seat = mySeat(ride, user?.id);
                    const live = isRideLiveForRider(ride, user?.id);
                    const over = isTripOverForRider(ride, user?.id);
                    const originLabel =
                      seat?.origin ?? (seat?.pickup ? formatPoint(seat.pickup) : 'Pickup');
                    const destLabel =
                      seat?.destination ?? (seat?.drop ? formatPoint(seat.drop) : 'Drop-off');

                    return (
                      <tr key={ride.id} className="hover:bg-slate-50/70">
                        <TD className="whitespace-nowrap">
                          <span className="font-semibold text-slate-900">#{ride.id}</span>
                          <span className="block text-xs text-slate-500">
                            {formatDateTime(ride.created_at)}
                          </span>
                        </TD>
                        <TD>
                          <span className="block font-medium text-slate-900">{originLabel}</span>
                          <span className="block text-xs text-slate-500">→ {destLabel}</span>
                        </TD>
                        <TD className="whitespace-nowrap">
                          <span className="font-medium text-slate-900">{ride.vehicle_type}</span>
                          {ride.is_shared && (
                            <span className="mt-0.5 flex items-center gap-1 text-xs text-teal-800">
                              <Users className="size-3" aria-hidden /> Shared
                            </span>
                          )}
                        </TD>
                        <TD className="whitespace-nowrap">
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {formatTk(seat?.fare_bdt)}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {formatKm(seat?.distance_km)}
                          </span>
                        </TD>
                        <TD className="whitespace-nowrap">
                          <div className="flex flex-wrap gap-1.5">
                            <StatusBadge status={ride.status} />
                            {seat && seat.status !== 'CONFIRMED' && seat.status !== 'DROPPED' && (
                              <StatusBadge status={seat.status} />
                            )}
                          </div>
                        </TD>
                        <TD className="text-right whitespace-nowrap">
                          {live ? (
                            <Link href="/rider" className={buttonClass('primary', 'sm')}>
                              Track live
                            </Link>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setSelectedRide(ride)}
                            >
                              <ReceiptText className="size-3.5" aria-hidden />
                              {over ? 'Receipt & rate' : 'Details'}
                            </Button>
                          )}
                        </TD>
                      </tr>
                    );
                  })}
                </TBody>
              </Table>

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
                { label: 'Vehicle', value: selectedRide.vehicle_type },
                {
                  label: 'Driver',
                  value: selectedRide.driver_id ? `Driver #${selectedRide.driver_id}` : 'Not assigned',
                },
                {
                  label: 'Cancel reason',
                  value: selectedRide.cancel_reason ?? '—',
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
