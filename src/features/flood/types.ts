/** Mirrors the backend's flood module (bhorsha/src/modules/flood) as riders and drivers see it. */
import type { LatLng } from '@/lib/geo';
import type { VehicleType } from '@/features/trips/types';

export type FloodVote = 'CONFIRM' | 'DENY';

export interface FloodReport extends LatLng {
  id: number;
  note: string | null;
  /** Bikes are not offered near a confirmed report. */
  confirmed: boolean;
  confirmations: number;
  confirmations_needed: number;
  denials: number;
  trusted_reporter: boolean;
  mine: boolean;
  my_vote: FloodVote | null;
  voting_open: boolean;
  distance_m: number | null;
  created_at: string;
  expires_at: string;
}

/** A zone in force now: a police directive or deep water that some vehicle types may not enter. */
export interface ActiveZone {
  id: number;
  kind: 'DIRECTIVE' | 'DEEP_WATER';
  vehicle_types: VehicleType[];
  area: { kind: 'circle'; center: LatLng; radiusM: number } | { kind: 'polygon'; points: LatLng[] };
  starts_at: string;
  ends_at: string;
  reason: string;
}

export const FLOOD_NOTE_MAX = 120;
