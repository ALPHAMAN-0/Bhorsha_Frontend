'use client';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { FilterChips, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { useReadPage } from '@/lib/api/use-read';
import { formatDateTime, formatTk } from '@/lib/format';
import { fareFiltersToSearch, parseFareFilters } from '../fares';
import { fareHistoryRead } from '../reads';

const VEHICLES = (['CAR', 'CNG', 'BIKE'] as const).map((value) => ({ value, label: VEHICLE_LABEL[value] }));

/** Every version of the prices. A ride keeps the version it was booked with. */
export function FareHistory() {
  const [filters, change] = useUrlFilters(parseFareFilters, fareFiltersToSearch);
  const history = useReadPage(fareHistoryRead(filters));
  return (
    <section aria-labelledby="fare-history" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="fare-history" className="text-card font-semibold text-ink">
            All versions
          </h2>
          <p className="text-note text-muted">A ride keeps the version it was booked with</p>
        </div>
        <FilterChips label="Vehicle" all="All" value={filters.vehicleType} options={VEHICLES} onChange={(vehicleType) => change({ vehicleType })} />
      </div>
      <Card>
        <ListState query={history} what="the versions" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No versions match" />}>
          {({ items, meta }) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>Vehicle</TH>
                    <TH>Used from</TH>
                    <TH>Until</TH>
                    <TH>Base fare</TH>
                    <TH>Each km</TH>
                    <TH>Each minute</TH>
                    <TH>Shared</TH>
                    <TH>Set by</TH>
                    <TH>Version</TH>
                  </tr>
                </THead>
                <TBody>
                  {items.map((rule) => (
                    <tr key={rule.id}>
                      <TD className="text-sm font-semibold">{VEHICLE_LABEL[rule.vehicleType]}</TD>
                      <TD>{formatDateTime(rule.effectiveFrom)}</TD>
                      <TD>{rule.effectiveTo ? formatDateTime(rule.effectiveTo) : <Badge tone="green">In use</Badge>}</TD>
                      <TD>{formatTk(rule.baseTk)}</TD>
                      <TD>{formatTk(rule.perKmTk)}</TD>
                      <TD>{formatTk(rule.perMinTk)}</TD>
                      <TD>{rule.shareDiscountPercent}% off</TD>
                      <TD>{rule.updatedBy ? <UserRef id={rule.updatedBy} /> : '—'}</TD>
                      <TD>#{rule.id}</TD>
                    </tr>
                  ))}
                </TBody>
              </Table>
              <Pagination {...meta} what="versions" onPage={(page) => change({ page })} />
            </>
          )}
        </ListState>
      </Card>
    </section>
  );
}
