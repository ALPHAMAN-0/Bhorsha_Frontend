'use client';

import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Select } from '@/components/ui/field';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { GOOGLE_MAPS_API_KEY } from '@/features/geo/config';
import { cn } from '@/lib/cn';
import { formatPoint, formatRelative, humanize } from '@/lib/format';
import { activeRides, hasPosition, isStaleDriver, onlineDrivers } from '../live-state';
import { type ConnectionStatus, useOpsLive } from '../use-ops-live';
import { LiveMap } from './live-map';
import { ApiError } from '@/lib/api/errors';
import Link from 'next/link';

const STATUS_LABEL: Record<ConnectionStatus, string> = {
  connecting: 'Connecting',
  live: 'Live',
  reconnecting: 'Reconnecting',
  unavailable: 'Not connected',
};

export function LiveConsole() {
  const { state, status, socketError, isLoading, error, refetch, isRefetching } = useOpsLive();
  const [vehicle, setVehicle] = useState('');
  const [selected, setSelected] = useState<number | null>(null);

  // A clock for the stale rule: a driver that stopped reporting is greyed and not counted as online.
  // (Starts at 0 for the prerender, which may not read the clock; nothing is stale until the first tick.)
  const [nowMs, setNowMs] = useState(0);
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const drivers = useMemo(() => onlineDrivers(state), [state]);
  const onlineCount = drivers.filter((driver) => !isStaleDriver(driver, nowMs)).length;
  const rides = useMemo(() => activeRides(state), [state]);
  const vehicleTypes = useMemo(
    () => [...new Set(drivers.flatMap((driver) => driver.vehicleTypes))].sort(),
    [drivers],
  );
  const shown = vehicle ? drivers.filter((driver) => driver.vehicleTypes.includes(vehicle)) : drivers;
  const withoutPosition = shown.filter((driver) => !hasPosition(driver)).length;

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy>
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-[28rem] w-full" />
      </div>
    );
  }
  if (error && !state.loaded) {
    const forbidden = error instanceof ApiError && error.status === 403;
    return (
      <div className="space-y-3">
        <ErrorAlert error={error} title={forbidden ? 'You cannot see the live map' : 'Could not load the live map'} />
        <Button variant="secondary" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={status === 'live' ? 'green' : status === 'unavailable' ? 'red' : 'amber'}>
          {status === 'live' ? <Wifi className="size-3" aria-hidden /> : <WifiOff className="size-3" aria-hidden />}
          {STATUS_LABEL[status]}
        </Badge>
        <span role="status" className="text-sm text-slate-600">
          {onlineCount} online {onlineCount === 1 ? 'driver' : 'drivers'}
          {drivers.length > onlineCount && ` (${drivers.length - onlineCount} not heard from lately)`} · {rides.length} active{' '}
          {rides.length === 1 ? 'ride' : 'rides'}
        </span>
        <Button variant="secondary" size="sm" loading={isRefetching} onClick={() => void refetch()} className="ml-auto">
          <RefreshCw className="size-4" aria-hidden /> Reload
        </Button>
      </div>

      {status !== 'live' && socketError && (
        <Alert tone="warning" title="Live updates are paused">
          {socketError}. The positions below are the last known ones; the page retries by itself.
        </Alert>
      )}
      {error && state.loaded && <ErrorAlert error={error} title="Could not refresh the snapshot" />}

      {GOOGLE_MAPS_API_KEY ? (
        <LiveMap drivers={shown} nowMs={nowMs} selectedId={selected} onSelect={setSelected} />
      ) : (
        <Alert tone="info" title="Map view is off">
          No Google Maps key is configured (NEXT_PUBLIC_GOOGLE_MAPS_API_KEY), so the drivers and rides are shown as tables.
        </Alert>
      )}

      <Card>
        <CardHeader
          title="Online drivers"
          description={withoutPosition > 0 ? `${withoutPosition} without a reported position yet.` : 'Positions update as drivers move.'}
          actions={
            <Field label="Vehicle" className="w-36">
              <Select value={vehicle} onChange={(event) => setVehicle(event.target.value)}>
                <option value="">All</option>
                {vehicleTypes.map((type) => (
                  <option key={type} value={type}>
                    {humanize(type)}
                  </option>
                ))}
              </Select>
            </Field>
          }
        />
        {shown.length === 0 ? (
          <EmptyState title="No drivers online" description={vehicle ? 'Try another vehicle type.' : 'Drivers appear here when they go online.'} />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Driver</TH>
                <TH>Vehicle</TH>
                <TH>Current ride</TH>
                <TH>Position</TH>
                <TH>Updated</TH>
                {GOOGLE_MAPS_API_KEY && <TH>Map</TH>}
              </tr>
            </THead>
            <TBody>
              {shown.map((driver) => {
                const stale = isStaleDriver(driver, nowMs);
                return (
                <tr
                  key={driver.driverId}
                  className={cn(driver.driverId === selected && 'bg-teal-50/60', stale && 'text-slate-400')}
                >
                  <TD className={stale ? 'font-medium' : 'font-medium text-slate-900'}>
                    #{driver.driverId}
                    {stale && <Badge tone="gray" className="ml-2">No recent position</Badge>}
                  </TD>
                  <TD>{driver.vehicleTypes.length ? driver.vehicleTypes.map(humanize).join(', ') : '—'}</TD>
                  <TD>
                    {driver.rideId ? (
                      <Link href={`/ops/dispatch?rideId=${driver.rideId}`} className="text-teal-800 underline underline-offset-2">
                        Ride #{driver.rideId}
                      </Link>
                    ) : (
                      <span className="text-slate-500">Free</span>
                    )}
                  </TD>
                  <TD className="font-mono text-xs">{formatPoint(hasPosition(driver) ? driver : null)}</TD>
                  <TD>{formatRelative(driver.at)}</TD>
                  {GOOGLE_MAPS_API_KEY && (
                    <TD>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!hasPosition(driver)}
                        aria-pressed={driver.driverId === selected}
                        onClick={() => setSelected(driver.driverId)}
                      >
                        Show
                      </Button>
                    </TD>
                  )}
                </tr>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

      <Card>
        <CardHeader title="Active rides" description="Status changes arrive over the socket; older versions are ignored." />
        {rides.length === 0 ? (
          <EmptyState title="No active rides" />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Ride</TH>
                <TH>Status</TH>
                <TH>Vehicle</TH>
                <TH>Driver</TH>
                <TH>Seats</TH>
                <TH>Requested</TH>
              </tr>
            </THead>
            <TBody>
              {rides.map((ride) => (
                <tr key={ride.rideId}>
                  <TD className="font-medium text-slate-900">
                    <Link href={`/ops/dispatch?rideId=${ride.rideId}`} className="text-teal-800 underline underline-offset-2">
                      #{ride.rideId}
                    </Link>
                    {ride.isShared && <Badge tone="teal" className="ml-2">Shared</Badge>}
                  </TD>
                  <TD>
                    <StatusBadge status={ride.status} />
                  </TD>
                  <TD>{ride.vehicleType ? humanize(ride.vehicleType) : '—'}</TD>
                  <TD>{ride.driverId ? `#${ride.driverId}` : 'Not assigned'}</TD>
                  <TD>{ride.isShared && ride.seatsFree !== null ? `${ride.seatsFree} free` : '—'}</TD>
                  <TD>{formatRelative(ride.createdAt)}</TD>
                </tr>
              ))}
            </TBody>
          </Table>
        )}
        <CardBody className="border-t border-slate-100 text-xs text-slate-500">
          Snapshot taken {formatRelative(state.snapshotAt)}.
        </CardBody>
      </Card>
    </div>
  );
}
