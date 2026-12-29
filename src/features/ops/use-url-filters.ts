'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import type { ParamSource } from '@/lib/query-params';

/**
 * The filters of a list, kept in the page's address: the list can be sent to a colleague and
 * survives a reload. Any change goes back to the first page. Needs a Suspense boundary.
 *
 * The address changes without the router: that would ask the server for the page again, while the
 * browser already loads the new rows.
 */
export function useUrlFilters<T extends object>(parse: (params: ParamSource) => T, toSearch: (filters: T) => string) {
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = useMemo(() => parse(params), [parse, params]);
  const change = (patch: Partial<T>) => {
    window.history.replaceState(null, '', `${pathname}${toSearch({ ...filters, ...('page' in filters ? { page: 1 } : {}), ...patch })}`);
  };
  return [filters, change] as const;
}
