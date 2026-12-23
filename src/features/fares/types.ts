import type { VehicleType } from '@/features/fleet/types';

/** One version of a vehicle type's prices (GET /fare-rules). A change makes a new version with a new id. */
export interface FareRule {
  id: number;
  vehicleType: VehicleType;
  baseTk: number;
  perKmTk: number;
  perMinTk: number;
  baseDistanceM: number;
  /** The legal limits. They change only with a new release of the API. */
  ceilingBaseTk: number;
  ceilingPerKmTk: number;
  shareDiscountPercent: number;
  effectiveFrom: string;
  /** Null: in use now. */
  effectiveTo: string | null;
  updatedBy: number | null;
}

/** What an Admin may change (PATCH /fare-rules/:id). */
export const FARE_FIELDS = ['baseTk', 'perKmTk', 'perMinTk', 'shareDiscountPercent'] as const;
export type FareField = (typeof FARE_FIELDS)[number];
export type FareChange = Partial<Record<FareField, number>>;
