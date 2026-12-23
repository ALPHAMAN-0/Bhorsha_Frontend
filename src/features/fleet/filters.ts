import type { DriverFilters } from '@/features/identity/types';
import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';

export const VERIFICATIONS = ['PENDING', 'VERIFIED', 'REJECTED'] as const;
export const DRIVER_PAGE_SIZE = 20;

export function parseDriverFilters(params: ParamSource): DriverFilters {
  return {
    page: positiveInt(params.get('page')) ?? 1,
    limit: DRIVER_PAGE_SIZE,
    verification: oneOf(params.get('verification'), VERIFICATIONS),
  };
}

export function driverFiltersToSearch(filters: DriverFilters): string {
  return toSearch({ verification: filters.verification, page: filters.page === 1 ? undefined : filters.page });
}
