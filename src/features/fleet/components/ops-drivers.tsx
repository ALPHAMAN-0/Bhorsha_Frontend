'use client';

import Link from 'next/link';
import { useState } from 'react';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useDrivers } from '@/features/identity/hooks';
import { FilterBar, FilterSelect, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { formatDateTime, formatRelative } from '@/lib/format';
import { DOCUMENT_LABEL, groupByDriver, useDocumentQueue } from '../documents';
import { driverFiltersToSearch, parseDriverFilters, VERIFICATIONS } from '../filters';

const LINK = 'font-medium text-teal-800 underline underline-offset-2';

/** Drivers whose papers wait for a decision, longest wait first. */
export function PaperQueue() {
  const [page, setPage] = useState(1);
  const queue = useDocumentQueue(page);
  return (
    <Card>
      <CardHeader title="Papers to review" description="Longest wait first. A driver can go online only once verified." />
      <ListState query={queue} what="the papers" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="Nothing to review" />}>
        {({ items, meta }) => (
          <>
            <ul className="divide-y divide-slate-100">
              {groupByDriver(items).map(({ driverId, documents }) => (
                <li key={driverId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 text-sm">
                  <span className="min-w-0">
                    <Link href={`/ops/drivers/${driverId}`} className={LINK}>
                      Driver #{driverId}
                    </Link>{' '}
                    <span className="text-slate-600">{documents.map((document) => DOCUMENT_LABEL[document.type]).join(', ')}</span>
                  </span>
                  <span className="text-xs text-slate-500">uploaded {formatRelative(documents[0].uploaded_at)}</span>
                </li>
              ))}
            </ul>
            {meta.total > meta.limit && <Pagination {...meta} onPage={setPage} />}
          </>
        )}
      </ListState>
    </Card>
  );
}

export function DriverList() {
  const [filters, change] = useUrlFilters(parseDriverFilters, driverFiltersToSearch);
  const drivers = useDrivers(filters);
  return (
    <Card>
      <CardHeader title="All drivers" />
      <FilterBar>
        <FilterSelect
          label="Verification"
          any="Any"
          value={filters.verification}
          options={VERIFICATIONS}
          onChange={(verification) => change({ verification })}
        />
      </FilterBar>
      <ListState query={drivers} what="the drivers" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No drivers match" />}>
        {({ items, meta }) => (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Driver</TH>
                  <TH>Verification</TH>
                  <TH>Phone</TH>
                  <TH>Licence</TH>
                  <TH>Now</TH>
                  <TH>Signed up</TH>
                </tr>
              </THead>
              <TBody>
                {items.map((driver) => (
                  <tr key={driver.userId} className="hover:bg-slate-50">
                    <TD>
                      <Link href={`/ops/drivers/${driver.userId}`} className={LINK}>
                        {driver.user.fullName}
                      </Link>
                    </TD>
                    <TD>
                      <StatusBadge status={driver.verification} />
                    </TD>
                    <TD className="whitespace-nowrap">{driver.user.phone}</TD>
                    <TD>{driver.licenceNo}</TD>
                    <TD>
                      <StatusBadge status={driver.status} />
                    </TD>
                    <TD className="whitespace-nowrap">{formatDateTime(driver.createdAt)}</TD>
                  </tr>
                ))}
              </TBody>
            </Table>
            <Pagination {...meta} onPage={(page) => change({ page })} />
          </>
        )}
      </ListState>
    </Card>
  );
}
