'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import type { ParamSource } from '@/lib/query-params';

/**
 * The filters of a list, kept in the page's address: the list can be sent to a colleague and
 * survives a reload. Any change goes back to the first page. Needs a Suspense boundary.
 */
export function useUrlFilters<T extends object>(parse: (params: ParamSource) => T, toSearch: (filters: T) => string) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = useMemo(() => parse(params), [parse, params]);
  const change = (patch: Partial<T>) => {
    router.replace(`${pathname}${toSearch({ ...filters, ...('page' in filters ? { page: 1 } : {}), ...patch })}`, { scroll: false });
  };
  return [filters, change] as const;
}
