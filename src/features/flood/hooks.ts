'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { ApiError } from '@/lib/api/errors';
import { currentPosition, type LatLng } from '@/lib/geo';
import { formatDateTime } from '@/lib/format';
import type { MapArea } from '@/features/trips/components/dhaka-map';
import { listActiveZones, listNearbyFloods, reportFlood, voteOnFlood } from './api';
import type { ActiveZone, FloodReport, FloodVote } from './types';

const floodKeys = {
  nearbyRoot: ['flood', 'nearby'] as const,
  nearby: (lat?: number, lng?: number) => ['flood', 'nearby', lat, lng] as const,
  zones: ['flood', 'zones'] as const,
};
const REFRESH_MS = 60_000;
/** About 100 m: moving the pin a little does not ask again. */
const coarse = (value: number) => Math.round(value * 1000) / 1000;

export function useNearbyFloods(near: LatLng | null | undefined) {
  const point = near ? { lat: coarse(near.lat), lng: coarse(near.lng) } : null;
  return useQuery({
    queryKey: floodKeys.nearby(point?.lat, point?.lng),
    queryFn: () => listNearbyFloods(point!),
    enabled: point !== null,
    refetchInterval: REFRESH_MS,
  });
}

export function useActiveZones() {
  return useQuery({ queryKey: floodKeys.zones, queryFn: listActiveZones, refetchInterval: REFRESH_MS });
}

/** Both a report and a vote are only worth something from the spot itself. */
async function here(): Promise<LatLng> {
  const position = await currentPosition();
  if (!position) throw new ApiError(0, 'NO_POSITION', 'We need your location for this. Allow it in your browser and try again.');
  return position;
}

export function useReportFlood() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (note: string) => reportFlood({ ...(await here()), ...(note.trim() ? { note: note.trim() } : {}) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: floodKeys.nearbyRoot }),
  });
}

export function useVoteOnFlood() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, vote }: { id: number; vote: FloodVote }) => voteOnFlood(id, { ...(await here()), vote }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: floodKeys.nearbyRoot }),
  });
}

/** What the map draws over the roads: zones in force, and reported deep water. */
export function toMapAreas(zones: ActiveZone[], floods: FloodReport[]): MapArea[] {
  return [
    ...zones.map((zone) => ({
      key: `zone-${zone.id}`,
      label: `${zone.reason} (no ${zone.vehicle_types.join(', ')} until ${formatDateTime(zone.ends_at)})`,
      tone: zone.kind === 'DIRECTIVE' ? ('ban' as const) : ('water' as const),
      ...(zone.area.kind === 'circle' ? { center: zone.area.center, radiusM: zone.area.radiusM } : { points: zone.area.points }),
    })),
    ...floods.map((flood) => ({
      key: `flood-${flood.id}`,
      label: `Deep water${flood.note ? `: ${flood.note}` : ''} (${flood.confirmed ? 'confirmed' : 'not confirmed yet'})`,
      tone: 'water' as const,
      unconfirmed: !flood.confirmed,
      center: { lat: flood.lat, lng: flood.lng },
      radiusM: 50,
    })),
  ];
}

/** The same array until the data changes, so the map does not draw it again on every render. */
export function useMapAreas(near: LatLng | null | undefined): MapArea[] {
  const zones = useActiveZones().data;
  const floods = useNearbyFloods(near).data;
  return useMemo(() => toMapAreas(zones ?? [], floods ?? []), [zones, floods]);
}
