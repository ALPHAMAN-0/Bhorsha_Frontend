'use client';

import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { FilterChips, FilterSelect, ListState, Toolbar } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { useReadPage } from '@/lib/api/use-read';
import { formatDateTime, formatTk } from '@/lib/format';
import { parsePaymentFilters, paymentFiltersToSearch } from '../filters';
import { paymentsRead } from '../reads';
import { PAYMENT_STATUSES, type PaymentPurpose } from '../types';
import { PAYMENT_STATUS, PaymentStatusBadge } from './payment-status-badge';

export const PURPOSE: Record<PaymentPurpose, string> = { RIDE_FARE: 'Ride fare', DRIVER_DUES: 'Driver dues' };

const PURPOSE_CHIPS = [
  { value: 'RIDE_FARE', label: 'Ride fares' },
  { value: 'DRIVER_DUES', label: 'Driver dues' },
] as const;

/** Every bKash payment, newest first. Cash fares have no payment. */
export function OpsPayments() {
  const [filters, change] = useUrlFilters(parsePaymentFilters, paymentFiltersToSearch);
  const payments = useReadPage(paymentsRead(filters));
  return (
    <section>
      <Toolbar>
        <FilterChips label="Paid for" all="All" value={filters.purpose} options={PURPOSE_CHIPS} onChange={(purpose) => change({ purpose })} />
        <FilterSelect label="Status" any="Any status" value={filters.status} options={PAYMENT_STATUSES} names={PAYMENT_STATUS} onChange={(status) => change({ status })} />
      </Toolbar>
      <Card>
        <ListState
          query={payments}
          what="the payments"
          isEmpty={({ items }) => items.length === 0}
          empty={<EmptyState title="No payments match" description="A cash fare is not listed: it never passes through bKash." />}
        >
          {({ items, meta }) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>Payment</TH>
                    <TH>Paid by</TH>
                    <TH>Amount</TH>
                    <TH>Paid back</TH>
                    <TH>Started</TH>
                    <TH>Status</TH>
                    <TH>
                      <span className="sr-only">Open</span>
                    </TH>
                  </tr>
                </THead>
                <TBody>
                  {items.map((payment) => (
                    <tr key={payment.id}>
                      <TD>
                        <span className="block text-sm font-semibold">{PURPOSE[payment.purpose]}</span>
                        <span className="block text-muted">
                          #{payment.id}
                          {payment.providerTrxId && `, bKash ${payment.providerTrxId}`}
                        </span>
                      </TD>
                      <TD>
                        <UserRef id={payment.payerUserId} />
                      </TD>
                      <TD className="font-semibold">{formatTk(payment.amountTk)}</TD>
                      <TD>{payment.refundedTk > 0 ? formatTk(payment.refundedTk) : '—'}</TD>
                      <TD>{formatDateTime(payment.createdAt)}</TD>
                      <TD>
                        <PaymentStatusBadge status={payment.status} />
                      </TD>
                      <TD className="text-right">
                        <TextLink href={`/ops/payments/${payment.id}`} aria-label={`Open payment ${payment.id}`}>
                          Open
                        </TextLink>
                      </TD>
                    </tr>
                  ))}
                </TBody>
              </Table>
              <Pagination {...meta} what="payments" onPage={(page) => change({ page })} />
            </>
          )}
        </ListState>
      </Card>
    </section>
  );
}
