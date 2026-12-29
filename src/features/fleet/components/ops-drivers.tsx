'use client';

import { Alert } from '@/components/ui/alert';
import { Badge, type Tone } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { useDrivers } from '@/features/identity/hooks';
import type { DriverReview } from '@/features/identity/types';
import { FilterChips, ListState, Toolbar } from '@/features/ops/list';
import { useNow } from '@/features/ops/use-now';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { formatDate, formatWait } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { DOCUMENT_LABEL, groupByDriver, useDocumentQueue } from '../documents';
import { DRIVER_PAGE_SIZE, type DriverListName, driverFiltersToSearch, parseDriverFilters } from '../filters';
import type { Verification } from '../types';

export const VERIFICATION_BADGE: Record<Verification, { label: string; tone: Tone }> = {
  PENDING: { label: 'Waiting', tone: 'blue' },
  VERIFIED: { label: 'Approved', tone: 'green' },
  REJECTED: { label: 'Rejected', tone: 'red' },
};

const driverPage = (verification: Verification, page: number) => ({ verification, page, limit: DRIVER_PAGE_SIZE });

/** O12 (Admin): new drivers, the longest wait first, and the papers that wait for a check. */
export function OpsDrivers() {
  const [{ list, page }, change] = useUrlFilters(parseDriverFilters, driverFiltersToSearch);
  const waiting = useDrivers(driverPage('PENDING', 1));
  const papers = useDocumentQueue(1);
  const options: Array<{ value: DriverListName; label: string }> = [
    { value: 'PENDING', label: `Waiting ${waiting.data?.meta.total ?? ''}` },
    { value: 'PAPERS', label: `Papers to check ${papers.data?.meta.total ?? ''}` },
    { value: 'VERIFIED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
  ];
  const onPage = (next: number) => change({ page: next });
  return (
    <>
      <Toolbar>
        <FilterChips label="Which drivers" value={list} options={options} onChange={(next) => change({ list: next })} />
      </Toolbar>
      {/* The key: another list does not show the rows of the last one while it loads. */}
      <Card key={list}>{list === 'PAPERS' ? <PaperTable page={page} onPage={onPage} /> : <DriverTable list={list} page={page} onPage={onPage} />}</Card>
      {(list === 'PENDING' || list === 'PAPERS') && (
        <Alert tone="info" title="Oldest first" className="mt-6">
          Try to answer new drivers within one day.
        </Alert>
      )}
    </>
  );
}

function DriverTable({ list, page, onPage }: { list: Verification; page: number; onPage: (page: number) => void }) {
  const drivers = useDrivers(driverPage(list, page));
  const now = useNow(60_000);
  const waiting = list === 'PENDING';
  return (
    <ListState
      query={drivers}
      what="the drivers"
      isEmpty={({ items }) => items.length === 0}
      empty={<EmptyState title={waiting ? 'Nobody is waiting' : list === 'VERIFIED' ? 'No driver is approved yet' : 'No driver was rejected'} />}
    >
      {({ items, meta }) => (
        <>
          <Table>
            <THead>
              <tr>
                <TH>Driver</TH>
                <TH>Licence number</TH>
                <TH>{waiting ? 'Papers' : 'Decided'}</TH>
                {waiting && <TH>Waiting</TH>}
                <TH>Status</TH>
                <TH>
                  <span className="sr-only">Open</span>
                </TH>
              </tr>
            </THead>
            <TBody>
              {items.map((driver) => (
                <tr key={driver.userId}>
                  <TD>
                    <span className="block text-sm font-semibold">{driver.user.fullName}</span>
                    <span className="block text-muted">{formatPhone(driver.user.phone)}</span>
                  </TD>
                  <TD>{driver.licenceNo}</TD>
                  <TD>{waiting ? <ToCheck driver={driver} /> : formatDate(driver.reviewedAt)}</TD>
                  {waiting && <TD>{now ? formatWait(driver.createdAt, now) : ''}</TD>}
                  <TD>
                    <Badge tone={VERIFICATION_BADGE[driver.verification].tone}>{VERIFICATION_BADGE[driver.verification].label}</Badge>
                  </TD>
                  <TD className="text-right">
                    <TextLink href={`/ops/drivers/${driver.userId}`} aria-label={`${waiting ? 'Review' : 'View'} ${driver.user.fullName}`}>
                      {waiting ? 'Review' : 'View'}
                    </TextLink>
                  </TD>
                </tr>
              ))}
            </TBody>
          </Table>
          <Pagination {...meta} what="drivers" onPage={onPage} />
        </>
      )}
    </ListState>
  );
}

/** GET /drivers has no papers, so this counts them in the first page of the queue. Past that page it says nothing. */
function ToCheck({ driver }: { driver: DriverReview }) {
  const queue = useDocumentQueue(1).data;
  if (!queue) return null;
  const count = queue.items.filter((document) => document.driver_id === driver.userId).length;
  if (count > 0) return <>{count} to check</>;
  return <span className="text-muted">{queue.meta.total > queue.items.length ? '—' : 'Nothing to check'}</span>;
}

function PaperTable({ page, onPage }: { page: number; onPage: (page: number) => void }) {
  const queue = useDocumentQueue(page);
  const now = useNow(60_000);
  return (
    <ListState query={queue} what="the papers" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No paper waits for a check" />}>
      {({ items, meta }) => (
        <>
          <Table>
            <THead>
              <tr>
                <TH>Driver</TH>
                <TH>Papers</TH>
                <TH>Waiting</TH>
                <TH>
                  <span className="sr-only">Open</span>
                </TH>
              </tr>
            </THead>
            <TBody>
              {groupByDriver(items).map(({ driverId, documents }) => (
                <tr key={driverId}>
                  <TD className="text-sm font-semibold">Driver #{driverId}</TD>
                  <TD className="whitespace-normal">{documents.map((document) => DOCUMENT_LABEL[document.type]).join(', ')}</TD>
                  <TD>{now ? formatWait(documents[0].uploaded_at, now) : ''}</TD>
                  <TD className="text-right">
                    <TextLink href={`/ops/drivers/${driverId}`} aria-label={`Review driver ${driverId}`}>
                      Review
                    </TextLink>
                  </TD>
                </tr>
              ))}
            </TBody>
          </Table>
          <Pagination {...meta} what="papers" onPage={onPage} />
        </>
      )}
    </ListState>
  );
}
