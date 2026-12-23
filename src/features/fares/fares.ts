import type { VehicleType } from '@/features/fleet/types';
import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { FARE_FIELDS, type FareChange, type FareField, type FareRule } from './types';

export const VEHICLE_TYPES = ['BIKE', 'CNG', 'CAR'] as const satisfies readonly VehicleType[];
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
export function fareChanges(rule: Pick<FareRule, FareField>, form: Record<FareField, string>): FareChange {
  return Object.fromEntries(FARE_FIELDS.filter((field) => form[field].trim() !== '' && Number(form[field]) !== rule[field]).map((field) => [field, Number(form[field])]));
}
