import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';

/** PAPERS is every paper that waits for a check, also a new one of a driver who was approved before. */
export const DRIVER_LISTS = ['PENDING', 'PAPERS', 'VERIFIED', 'REJECTED'] as const;
export type DriverListName = (typeof DRIVER_LISTS)[number];

export const DRIVER_PAGE_SIZE = 20;

export function parseDriverFilters(params: ParamSource): { list: DriverListName; page: number } {
  return { list: oneOf(params.get('list'), DRIVER_LISTS) ?? 'PENDING', page: positiveInt(params.get('page')) ?? 1 };
}

export function driverFiltersToSearch({ list, page }: { list: DriverListName; page: number }): string {
  return toSearch({ list: list === 'PENDING' ? undefined : list, page: page === 1 ? undefined : page });
}
