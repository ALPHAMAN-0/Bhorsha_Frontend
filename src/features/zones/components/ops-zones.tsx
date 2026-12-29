'use client';

import { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/table';
import { FilterChips, ListState, Toolbar } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { useReadPage } from '@/lib/api/use-read';
import { zonesRead } from '../reads';
import { parseZoneFilters, zoneFiltersToSearch, zoneShape } from '../zones';
import { useListMap } from './use-list-map';
import { ZoneRows } from './zone-rows';

const LIVE_CHIPS = [
  { value: 'yes', label: 'In force' },
  { value: 'no', label: 'Not in force' },
] as const;
const KIND_CHIPS = [
  { value: 'DIRECTIVE', label: 'Directives' },
  { value: 'DEEP_WATER', label: 'Deep water' },
] as const;

/** Every zone, with a map of the ones that are listed. */
export function OpsZones() {
  const [filters, change] = useUrlFilters(parseZoneFilters, zoneFiltersToSearch);
  const zones = useReadPage(zonesRead(filters));
  const shapes = useMemo(() => zones.data?.items.map(zoneShape) ?? [], [zones.data]);
  const [map, show] = useListMap(shapes);
  return (
    <>
      {map}
      <Toolbar>
        <FilterChips label="Now" all="All zones" value={filters.live} options={LIVE_CHIPS} onChange={(live) => change({ live })} />
        <FilterChips label="Kind" all="Any kind" value={filters.kind} options={KIND_CHIPS} onChange={(kind) => change({ kind })} />
      </Toolbar>
      <Card>
        <ListState query={zones} what="the zones" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No zones match" />}>
          {({ items, meta }) => (
            <>
              <ZoneRows zones={items} onShow={show} />
              <Pagination {...meta} what="zones" onPage={(page) => change({ page })} />
            </>
          )}
        </ListState>
      </Card>
    </>
  );
}
