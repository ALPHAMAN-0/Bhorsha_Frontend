import type { VehicleType } from '@/features/fleet/types';
import type { LatLng } from '@/lib/geo';

/** Mirrors the staff side of the backend's flood module (bhorsha/src/modules/flood). */

/** DIRECTIVE: a ban by the authorities, such as motorcycles on a holiday. DEEP_WATER: a flooded spot. */
export const ZONE_KINDS = ['DIRECTIVE', 'DEEP_WATER'] as const;
export type ZoneKind = (typeof ZONE_KINDS)[number];

/** GET /zone-rules: where some vehicle types are not offered, and until when. */
export interface ZoneRule {
  id: number;
  kind: ZoneKind;
  vehicle_types: VehicleType[];
  /** The area is a circle or a polygon; the other one is null. */
  center_lat: number | null;
  center_lng: number | null;
  radius_m: number | null;
  polygon: LatLng[] | null;
  starts_at: string;
  ends_at: string;
  /** Riders see this. */
  reason: string;
  active: boolean;
  created_by: number;
  created_at: string;
  removed_at: string | null;
  removed_by: number | null;
}

export interface NewZoneRule {
  kind: ZoneKind;
  vehicle_types: VehicleType[];
  center_lat?: number;
  center_lng?: number;
  radius_m?: number;
  polygon?: LatLng[];
  starts_at?: string;
  ends_at?: string;
  reason: string;
}

/** The kind and the area of a zone are fixed. */
export type ZoneRuleChange = Partial<Pick<ZoneRule, 'vehicle_types' | 'starts_at' | 'ends_at' | 'reason'>>;

/** GET /flood-reports: deep water that a rider or driver reported, as staff see it. */
export interface StaffFloodReport extends LatLng {
  id: number;
  reporter_id: number;
  note: string | null;
  confirmed: boolean;
  /** People besides the reporter who say there is water. */
  confirms: number;
  denials: number;
  trusted_reporter: boolean;
  created_at: string;
  expires_at: string;
  /** Not over yet and not removed. */
  active: boolean;
  removed_at: string | null;
  removed_by: number | null;
  removal_reason: string | null;
}

export const ZONE_REASON_MAX = 300;
export const REMOVAL_REASON_MAX = 500;
export const RADIUS_MAX_M = 50_000;
export const CORNERS_MAX = 50;
