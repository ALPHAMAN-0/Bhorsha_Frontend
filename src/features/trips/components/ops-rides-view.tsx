'use client';

import { Car, Eye, RefreshCw, ShieldAlert, Users } from 'lucide-react';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { Select } from '@/components/ui/field';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useSession } from '@/features/identity/hooks';
import { formatDateTime, formatKm, formatPoint, formatTk, humanize } from '@/lib/format';
import { useAllRides, useRide } from '../hooks';
import { RIDE_STATUSES, type RideStatus } from '../types';

function OpsRideInspectDialog({
  rideId,
  onClose,
}: {
  rideId: number | null;
  onClose: () => void;
}) {
  const rideQuery = useRide(rideId, rideId !== null);
  const ride = rideQuery.data;

  return (
    <Dialog
      open={rideId !== null}
      onClose={onClose}
      title={rideId ? `Inspect Ride #${rideId}` : ''}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {rideQuery.isLoading ? (
        <PageSkeleton />
      ) : rideQuery.isError ? (
        <ErrorAlert error={rideQuery.error} title="Could not load ride details" />
      ) : ride ? (
        <div className="space-y-4">
          <DetailList
            items={[
              { label: 'Status', value: <StatusBadge status={ride.status} /> },
              {
                label: 'Vehicle & Sharing',
                value: `${ride.vehicle_type} · ${ride.is_shared ? 'Shared' : 'Solo'}`,
              },
              {
                label: 'Seats',
                value: `${ride.seats_total - ride.seats_free}/${ride.seats_total} booked (${ride.seats_free} free)`,
              },
              {
                label: 'Driver / Vehicle ID',
                value: ride.driver_id ? `Driver #${ride.driver_id} (Vehicle #${ride.vehicle_id ?? '—'})` : 'Unassigned',
              },
              { label: 'Created', value: formatDateTime(ride.created_at) },
              {
                label: 'Cancel reason',
                value: ride.cancel_reason ? humanize(ride.cancel_reason) : '—',
              },
            ]}
          />

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Passengers ({ride.passengers.length})
            </h3>
            {ride.passengers.length === 0 ? (
              <p className="text-xs text-slate-500">No passenger rows attached.</p>
            ) : (
              <div className="space-y-2">
                {ride.passengers.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        Rider #{p.rider_id} · {p.seats} {p.seats === 1 ? 'seat' : 'seats'}
                      </span>
                      <StatusBadge status={p.status} />
                    </div>
                    <p className="mt-1 text-slate-600">
                      {p.origin ?? formatPoint(p.pickup)} → {p.destination ?? formatPoint(p.drop)} (
                      {formatKm(p.distance_km)})
                    </p>
                    <p className="mt-0.5 text-slate-500">
                      Locked fare <strong className="text-slate-800">{formatTk(p.fare_bdt)}</strong> · BRTA cap{' '}
                      {formatTk(p.ceiling_bdt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}

/**
 * /ops/rides oversight console for Support Officers and Admins (GET /rides).
 * Enforces staff role visibility in UI in addition to backend @Roles guard.
 */
export function OpsRidesView() {
  const { data: user, isPending: sessionLoading } = useSession();
  const [statusFilter, setStatusFilter] = useState<RideStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [inspectId, setInspectId] = useState<number | null>(null);
  const limit = 20;

  const isStaff = user?.role === 'ADMIN' || user?.role === 'SUPPORT';

  const ridesQuery = useAllRides(
    {
      page,
      limit,
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    },
    Boolean(isStaff),
  );

  if (sessionLoading) return <PageSkeleton />;

  if (!isStaff) {
    return (
      <Alert tone="error" title="Restricted to Support Officers and Admins">
        <span className="inline-flex items-center gap-1.5">
          <ShieldAlert className="size-4" aria-hidden />
          Your current role cannot view all platform rides (API returns 403).
        </span>
      </Alert>
    );
  }

  const items = ridesQuery.data?.items ?? [];
  const meta = ridesQuery.data?.meta ?? { page, limit, total: items.length };

  return (
    <>
      <Card>
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <span>All platform rides</span>
              <Badge tone="teal">{meta.total} total</Badge>
            </span>
          }
          description="Live platform oversight across solo and shared rides, filtered by ride status."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-44">
                <Select
                  aria-label="Filter rides by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as RideStatus | 'ALL');
                    setPage(1);
                  }}
                >
                  <option value="ALL">All statuses</option>
                  {RIDE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {humanize(s)}
                    </option>
                  ))}
                </Select>
              </div>
              <Button variant="secondary" size="sm" onClick={() => void ridesQuery.refetch()}>
                <RefreshCw className="size-3.5" aria-hidden />
                Refresh
              </Button>
            </div>
          }
        />

        <CardBody className="p-0">
          {ridesQuery.isLoading ? (
            <div className="p-5">
              <PageSkeleton />
            </div>
          ) : ridesQuery.isError ? (
            <div className="p-5">
              <ErrorAlert error={ridesQuery.error} title="Could not load platform rides" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Car className="size-5" aria-hidden />}
              title="No matching rides"
              description="No rides match the selected status filter right now."
            />
          ) : (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>Ride</TH>
                    <TH>Vehicle &amp; Seats</TH>
                    <TH>Driver</TH>
                    <TH>Passengers</TH>
                    <TH>Status</TH>
                    <TH>Created</TH>
                    <TH className="text-right">Inspect</TH>
                  </tr>
                </THead>
                <TBody>
                  {items.map((ride) => (
                    <tr key={ride.id} className="hover:bg-slate-50/70">
                      <TD className="font-semibold text-slate-900 whitespace-nowrap">#{ride.id}</TD>
                      <TD className="whitespace-nowrap">
                        <span className="font-medium text-slate-900">{ride.vehicle_type}</span>
                        <span className="block text-xs text-slate-500">
                          {ride.seats_total - ride.seats_free}/{ride.seats_total} seats
                          {ride.is_shared && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-teal-800">
                              <Users className="size-3" aria-hidden /> Shared
                            </span>
                          )}
                        </span>
                      </TD>
                      <TD className="whitespace-nowrap">
                        {ride.driver_id ? `Driver #${ride.driver_id}` : '—'}
                      </TD>
                      <TD className="whitespace-nowrap">{ride.passengers.length} rider(s)</TD>
                      <TD className="whitespace-nowrap">
                        <StatusBadge status={ride.status} />
                      </TD>
                      <TD className="text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(ride.created_at)}
                      </TD>
                      <TD className="text-right whitespace-nowrap">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setInspectId(ride.id)}
                        >
                          <Eye className="size-3.5" aria-hidden />
                          Inspect
                        </Button>
                      </TD>
                    </tr>
                  ))}
                </TBody>
              </Table>

              <Pagination
                page={meta.page}
                limit={meta.limit}
                total={meta.total}
                onPage={(next) => setPage(next)}
              />
            </>
          )}
        </CardBody>
      </Card>

      <OpsRideInspectDialog rideId={inspectId} onClose={() => setInspectId(null)} />
    </>
  );
}
