'use client';

import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Segmented } from '@/components/ui/field';
import { Pagination } from '@/components/ui/table';
import { FilterBar, FilterSelect, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { useFloodReports, useZones } from '../hooks';
import { ZONE_KINDS } from '../types';
import { floodShape, LIVE, type MapShape, parseZoneFilters, type ZoneFilters, zoneFiltersToSearch, zoneShape } from '../zones';
import { FloodRows } from './flood-rows';
import { ZoneMap } from './zone-map';
import { ZoneRows } from './zone-rows';

type Change = (patch: Partial<ZoneFilters>) => void;

export function OpsZones() {
  const [filters, change] = useUrlFilters(parseZoneFilters, zoneFiltersToSearch);
  return (
    <div className="space-y-4">
      <Segmented
        name="view"
        value={filters.view}
        onChange={(view) => change({ view, live: undefined, kind: undefined })}
        options={[
          { value: 'zones', label: 'Zones' },
          { value: 'floods', label: 'Flood reports' },
        ]}
      />
      {filters.view === 'zones' ? <ZoneList filters={filters} change={change} /> : <FloodList filters={filters} change={change} />}
    </div>
  );
}

function ZoneList({ filters, change }: { filters: ZoneFilters; change: Change }) {
  const zones = useZones(filters);
  const shapes = useMemo(() => zones.data?.items.map(zoneShape) ?? [], [zones.data]);
  const [map, show] = useListMap(shapes);
  return (
    <Card>
      <CardHeader title="All zones" description="A vehicle type that a zone bans is not offered on any route through it. Riders see the zone and its reason." />
      <FilterBar>
        <FilterSelect label="Now" any="All zones" value={filters.live} options={LIVE} names={{ yes: 'In force', no: 'Not in force' }} onChange={(live) => change({ live })} />
        <FilterSelect label="Kind" any="Any kind" value={filters.kind} options={ZONE_KINDS} onChange={(kind) => change({ kind })} />
      </FilterBar>
      {map}
      <ListState query={zones} what="the zones" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No zones match" />}>
        {({ items, meta }) => (
          <>
            <ZoneRows zones={items} onShow={show} />
            <Pagination {...meta} onPage={(page) => change({ page })} />
          </>
        )}
      </ListState>
    </Card>
  );
}

function FloodList({ filters, change }: { filters: ZoneFilters; change: Change }) {
  const reports = useFloodReports(filters);
  const shapes = useMemo(() => reports.data?.items.map(floodShape) ?? [], [reports.data]);
  const [map, show] = useListMap(shapes);
  return (
    <Card>
      <CardHeader
        title="All flood reports"
        description="Riders and drivers report deep water. A report by a driver with 100 trips and no strikes is confirmed at once. Any other is confirmed when 3 more people say there is water than say there is none. Bikes are not offered on routes through confirmed water. A report ends after 3 hours."
      />
      <FilterBar>
        <FilterSelect label="Now" any="All reports" value={filters.live} options={LIVE} names={{ yes: 'Live', no: 'Ended or removed' }} onChange={(live) => change({ live })} />
      </FilterBar>
      {map}
      <ListState query={reports} what="the flood reports" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No flood reports match" />}>
        {({ items, meta }) => (
          <>
            <FloodRows reports={items} onShow={show} />
            <Pagination {...meta} onPage={(page) => change({ page })} />
          </>
        )}
      </ListState>
    </Card>
  );
}

/** The map above a list: everything that is listed, or the one row that was asked for. */
function useListMap(shapes: MapShape[]) {
  const [shownId, setShownId] = useState<MapShape['id'] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // A row that has left the list (another page, removed) is not looked for any more.
  const shown = useMemo(() => shapes.filter(({ id }) => id === shownId), [shapes, shownId]);
  const map = (
    <div ref={box} className="relative scroll-mt-20 border-b border-slate-100">
      <ZoneMap shapes={shown.length > 0 ? shown : shapes} className="h-64 sm:h-80" />
      {shown.length > 0 && (
        <Button variant="secondary" size="sm" className="absolute top-3 right-3" onClick={() => setShownId(null)}>
          Show all
        </Button>
      )}
    </div>
  );
  const show = (id: MapShape['id']) => {
    setShownId(id);
    box.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  return [map, show] as const;
}
