import { useState } from 'react';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { FilterSelect } from '@/features/ops/list';
import { ago } from '@/features/sos/sos';
import { driverText, hasPosition, isStaleDriver, type LiveDriver, type LiveRide } from '../live-state';
import { vehicleNames } from '../live-view';

/** The drivers and rides of the live map as text: for the keyboard, for people who hear the page, and to compare. */
export function LiveTables({ drivers, rides, now, onShow }: { drivers: LiveDriver[]; rides: LiveRide[]; now: number; onShow: (driverId: number) => void }) {
  return (
    <div className="space-y-6">
      <Drivers drivers={drivers} now={now} onShow={onShow} />
      <Rides rides={rides} now={now} />
    </div>
  );
}

const rideHref = (rideId: number) => `/ops/dispatch?rideId=${rideId}`;

function Drivers({ drivers, now, onShow }: { drivers: LiveDriver[]; now: number; onShow: (driverId: number) => void }) {
  const [vehicle, setVehicle] = useState<string>();
  const vehicles = [...new Set(drivers.flatMap(({ vehicleTypes }) => vehicleTypes))].sort();
  const shown = vehicle ? drivers.filter(({ vehicleTypes }) => vehicleTypes.includes(vehicle)) : drivers;
  return (
    <Card>
      <CardHeader
        title="Drivers"
        actions={
          <FilterSelect
            label="Vehicle"
            any="All"
            value={vehicle}
            options={vehicles}
            names={Object.fromEntries(vehicles.map((type) => [type, vehicleNames([type])]))}
            onChange={setVehicle}
          />
        }
      />
      {shown.length === 0 ? (
        <EmptyState title="No drivers online" description={vehicle ? 'Try another vehicle.' : 'Drivers appear here when they go online.'} />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Driver</TH>
              <TH>Vehicle</TH>
              <TH>Now</TH>
              <TH>Last position</TH>
              <TH>
                <span className="sr-only">Actions</span>
              </TH>
            </tr>
          </THead>
          <TBody>
            {shown.map((driver) => (
              <tr key={driver.driverId}>
                <TD className="font-semibold">Driver {driver.driverId}</TD>
                <TD>{vehicleNames(driver.vehicleTypes) || '—'}</TD>
                <TD>
                  {driver.rideId === null ? (
                    <Badge tone="green">Free</Badge>
                  ) : (
                    <TextLink href={rideHref(driver.rideId)}>On ride {driver.rideId}</TextLink>
                  )}
                </TD>
                <TD>
                  {driver.at ? ago(driver.at, now) : 'None yet'}
                  {isStaleDriver(driver, now) && (
                    <Badge tone="amber" className="ml-2">
                      Silent
                    </Badge>
                  )}
                </TD>
                <TD className="text-right">
                  {hasPosition(driver) && (
                    <Button variant="ghost" size="sm" aria-label={`Show driver ${driver.driverId} on the map`} onClick={() => onShow(driver.driverId)}>
                      Show on map
                    </Button>
                  )}
                </TD>
              </tr>
            ))}
          </TBody>
        </Table>
      )}
    </Card>
  );
}

function Rides({ rides, now }: { rides: LiveRide[]; now: number }) {
  return (
    <Card>
      <CardHeader title="Rides" />
      {rides.length === 0 ? (
        <EmptyState title="No rides right now" />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Ride</TH>
              <TH>Status</TH>
              <TH>Vehicle</TH>
              <TH>Driver</TH>
              <TH>Free seats</TH>
              <TH>Asked</TH>
            </tr>
          </THead>
          <TBody>
            {rides.map((ride) => (
              <tr key={ride.rideId}>
                <TD className="font-semibold">
                  <TextLink href={rideHref(ride.rideId)}>Ride {ride.rideId}</TextLink>
                </TD>
                <TD>
                  <StatusBadge status={ride.status} />
                </TD>
                <TD>
                  {ride.vehicleType ? vehicleNames([ride.vehicleType]) : '—'}
                  {ride.isShared && ', shared'}
                </TD>
                <TD>{driverText(ride)}</TD>
                <TD>{ride.isShared && ride.seatsFree !== null ? ride.seatsFree : '—'}</TD>
                <TD>{ride.createdAt ? ago(ride.createdAt, now) : '—'}</TD>
              </tr>
            ))}
          </TBody>
        </Table>
      )}
    </Card>
  );
}
