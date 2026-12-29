import { VEHICLE_LABEL, VEHICLE_TYPES, type VehicleType } from '@/features/fleet/types';
import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { FARE_FIELDS, type FareChange, type FareField, type FareRule } from './types';

export const FARE_HISTORY_PAGE_SIZE = 10;

/** Of the earlier prices; the prices in use now are always all shown. */
export interface FareHistoryFilters {
  page: number;
  vehicleType?: VehicleType;
}

export const parseFareFilters = (params: ParamSource): FareHistoryFilters => ({
  page: positiveInt(params.get('page')) ?? 1,
  vehicleType: oneOf(params.get('vehicleType'), VEHICLE_TYPES),
});

export const fareFiltersToSearch = ({ page, vehicleType }: FareHistoryFilters): string => toSearch({ vehicleType, page: page === 1 ? undefined : page });

/** Only what is different: each saved change starts a new version of the prices. */
export function fareChanges(rule: Pick<FareRule, FareField>, checked: Record<FareField, number>): FareChange {
  return Object.fromEntries(FARE_FIELDS.filter((field) => checked[field] !== rule[field]).map((field) => [field, checked[field]]));
}

/** "the car fare", "the CNG fare" */
export const fareName = (type: VehicleType): string => `${type === 'CNG' ? 'CNG' : VEHICLE_LABEL[type].toLowerCase()} fare`;

/** What the first price covers: "2 km". */
export const firstKm = (rule: Pick<FareRule, 'baseDistanceM'>): string => `${rule.baseDistanceM / 1000} km`;

export const EXAMPLE_KM = 10;

/**
 * What the typed prices make of a 10 km ride, for the Admin who is choosing them. Nobody pays this:
 * the API works out every real fare, with the minutes and the busy hours (ADR-0004).
 */
export function exampleRide(prices: Record<'baseTk' | 'perKmTk' | 'shareDiscountPercent', number>, baseDistanceM: number) {
  const restKm = EXAMPLE_KM - baseDistanceM / 1000;
  const rest = restKm * prices.perKmTk;
  const alone = prices.baseTk + rest;
  return { restKm, rest, alone, shared: alone * (1 - prices.shareDiscountPercent / 100) };
}
