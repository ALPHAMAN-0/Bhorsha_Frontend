'use client';

import { useState } from 'react';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { distanceKm, type Place } from '@/lib/geo';
import type { RouteSummary } from '../types';
import { PlaceSearch } from './place-search';
import { RideMap } from './ride-map';

/**
 * Pickup and drop-off search, the map, and the road distance between them. The
 * rider's "Book a ride" page can reuse it and send route.distanceKm with the
 * fare quote, so the quote follows the road instead of a straight line.
 * Must sit inside a MapsProvider.
 */
export function TripPlanner() {
  const [pickup, setPickup] = useState<Place | null>(null);
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [route, setRoute] = useState<RouteSummary | null>(null);
  const [routeFailed, setRouteFailed] = useState(false);

  function choose(set: (place: Place) => void) {
    return (place: Place) => {
      set(place);
      setRoute(null);
      setRouteFailed(false);
    };
  }

  function handleRoute(next: RouteSummary | null) {
    setRoute(next);
    setRouteFailed(next === null);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">Pickup</span>
          <PlaceSearch placeholder="Where are you?" onSelect={choose(setPickup)} />
        </div>
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">Drop-off</span>
          <PlaceSearch placeholder="Where to?" onSelect={choose(setDropoff)} />
        </div>
      </div>

      <RideMap pickup={pickup} dropoff={dropoff} onRoute={handleRoute} className="h-96" />

      {pickup && dropoff && (
        <Card>
          <CardHeader title="Trip" />
          <CardBody>
            <DetailList
              items={[
                { label: 'Pickup', value: pickup.label },
                { label: 'Drop-off', value: dropoff.label },
                {
                  label: 'Road distance',
                  value: route ? `${route.distanceKm} km` : routeFailed ? 'No route found' : 'Finding the route…',
                },
                {
                  label: 'Driving time',
                  value: route?.durationMin != null ? `${route.durationMin} min` : '—',
                },
                { label: 'Straight line', value: `${distanceKm(pickup, dropoff)} km` },
              ]}
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}
