'use client';

import type { ReactNode } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';
import { formatTk } from '@/lib/format';
import { useDriverEarnings } from '../hooks';
import { LedgerEntries } from './ledger-entries';
import { SettleDuesButton } from './settle-dues-button';

/** What the platform and the driver owe each other, and the entries behind it. */
export function DriverEarningsView() {
  const earnings = useDriverEarnings();
  if (earnings.isError) return <ErrorAlert error={earnings.error} title="Your earnings did not load" />;
  if (earnings.isPending) return <Skeleton className="h-64 w-full" />;
  const { duesTk, earningsTk, netTk, duesLimitTk, canGoOnline, rideEarnings } = earnings.data.pages[0].data;
  const counted = (amountTk: number, count: number): ReactNode => `${formatTk(amountTk)} (${count})`;

  return (
    <div className="space-y-6">
      {!canGoOnline && (
        <Alert tone="warning" title="You cannot go online until you settle your dues">
          You owe more than the limit of {formatTk(duesLimitTk)}.
        </Alert>
      )}
      <Card>
        <CardBody className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-700">{netTk < 0 ? 'You owe Bhorsha Ride' : netTk > 0 ? 'Bhorsha Ride owes you' : 'Nothing owed either way'}</p>
            <p className="mt-1 text-3xl font-semibold text-slate-900 tabular-nums">{formatTk(Math.abs(netTk))}</p>
            <p className="mt-1 text-xs text-slate-500">
              {formatTk(earningsTk)} earned, less {formatTk(duesTk)} in dues. You can work while you owe up to {formatTk(duesLimitTk)}.
            </p>
          </div>
          {netTk < 0 && <SettleDuesButton amountTk={-netTk} />}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="From your rides" description="Everything so far. The cash you hold is yours, less the commission." />
        <CardBody>
          <DetailList
            items={[
              { label: 'Cash fares collected', value: counted(rideEarnings.cashFaresCollectedTk, rideEarnings.cashRideCount) },
              { label: 'Commission on them', value: formatTk(rideEarnings.cashCommissionTk) },
              { label: 'Cash you keep', value: formatTk(rideEarnings.netCashEarningsTk) },
              { label: 'Cancellation fees', value: counted(rideEarnings.cancellationFeesEarnedTk, rideEarnings.cancellationFeeCount) },
              { label: 'Jam protection', value: formatTk(rideEarnings.jamProtectionTk) },
            ]}
          />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Entries" />
        <LedgerEntries
          entries={earnings.data.pages.flatMap((page) => page.data.entries)}
          hasMore={earnings.hasNextPage}
          loadingMore={earnings.isFetchingNextPage}
          onMore={() => void earnings.fetchNextPage()}
          empty="Your first finished ride shows up here."
        />
      </Card>
    </div>
  );
}
