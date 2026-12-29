'use client';

import { useQuery } from '@tanstack/react-query';
import { Banknote } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, PageSkeleton } from '@/components/ui/feedback';
import { formatDateTime, formatTk } from '@/lib/format';
import { getMyPayments } from '../api';

const PAGE_SIZE = 10;

/** Rider payments from GET /payments/my. Real API data only. */
export function RiderPayments() {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['rider-payments', page],
    queryFn: () => getMyPayments(page, PAGE_SIZE),
  });
  const items = query.data?.items ?? [];
  const total = query.data?.meta?.total ?? items.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <PageHeader className="mb-0" eyebrow={null} title="Payments" description="Your ride payments, newest first." />
      <Card>
        <CardBody className="space-y-4">
          {query.isLoading ? (
            <PageSkeleton />
          ) : query.isError ? (
            <ErrorAlert error={query.error} title="Could not load payments" />
          ) : items.length === 0 ? (
            <EmptyState icon={<Banknote className="size-5" aria-hidden />} title="No payments yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((payment, index) => {
                const amount = payment.amount_bdt ?? payment.amount;
                const rideId = payment.ride_id ?? payment.rideId;
                const when = payment.created_at ?? payment.createdAt;
                return (
                  <li key={payment.id ?? index} className="flex flex-wrap items-center gap-3 py-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
                      <Banknote className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-[#10231b]">
                        {rideId ? `Ride ${rideId}` : 'Ride payment'}
                      </span>
                      <span className="block text-sm text-slate-600">
                        {[payment.method, payment.status, when ? formatDateTime(when) : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="font-bold text-[#10231b]">{amount !== undefined ? formatTk(amount) : '—'}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {pages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="secondary" disabled={page <= 1 || query.isFetching} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-sm text-slate-600">Page {page} of {pages}</span>
              <Button variant="secondary" disabled={page >= pages || query.isFetching} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
