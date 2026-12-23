'use client';

import Link from 'next/link';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { FilterBar, FilterSelect, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { formatDateTime, formatTk } from '@/lib/format';
import { parsePaymentFilters, paymentFiltersToSearch } from '../filters';
import { usePayments } from '../hooks';
import { PAYMENT_PURPOSES, PAYMENT_STATUSES, type PaymentPurpose } from '../types';
import { PaymentStatusBadge } from './payment-status-badge';

export const PURPOSE: Record<PaymentPurpose, string> = { RIDE_FARE: 'Ride fare', DRIVER_DUES: 'Driver dues' };

/** Every bKash payment, newest first. Cash fares have no payment. */
export function OpsPayments() {
  const [filters, change] = useUrlFilters(parsePaymentFilters, paymentFiltersToSearch);
  const payments = usePayments(filters);
  return (
    <Card>
      <CardHeader title="All payments" description="Cash fares are not listed: they never pass through bKash." />
      <FilterBar>
        <FilterSelect label="Status" any="Any status" value={filters.status} options={PAYMENT_STATUSES} onChange={(status) => change({ status })} />
        <FilterSelect label="Paid for" any="Anything" value={filters.purpose} options={PAYMENT_PURPOSES} names={PURPOSE} onChange={(purpose) => change({ purpose })} />
      </FilterBar>
      <ListState
        query={payments}
        what="the payments"
        isEmpty={(page) => page.items.length === 0}
        empty={<EmptyState title="No payments match" description="Try another status." />}
      >
        {(page) => (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Payment</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Amount</TH>
                  <TH className="text-right">Refunded</TH>
                  <TH>Paid for</TH>
                  <TH>Payer</TH>
                  <TH>bKash id</TH>
                  <TH>Started</TH>
                </tr>
              </THead>
              <TBody>
                {page.items.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50">
                    <TD>
                      <Link href={`/ops/payments/${payment.id}`} className="font-medium text-teal-800 underline underline-offset-2">
                        #{payment.id}
                      </Link>
                    </TD>
                    <TD>
                      <PaymentStatusBadge status={payment.status} />
                    </TD>
                    <TD className="text-right tabular-nums">{formatTk(payment.amountTk)}</TD>
                    <TD className="text-right tabular-nums">{payment.refundedTk > 0 ? formatTk(payment.refundedTk) : '—'}</TD>
                    <TD>{PURPOSE[payment.purpose]}</TD>
                    <TD>#{payment.payerUserId}</TD>
                    <TD className="font-mono text-xs">{payment.providerTrxId ?? '—'}</TD>
                    <TD className="whitespace-nowrap">{formatDateTime(payment.createdAt)}</TD>
                  </tr>
                ))}
              </TBody>
            </Table>
            <Pagination {...page.meta} onPage={(next) => change({ page: next })} />
          </>
        )}
      </ListState>
    </Card>
  );
}
