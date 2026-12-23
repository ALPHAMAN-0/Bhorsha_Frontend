'use client';

import { Banknote, Smartphone } from 'lucide-react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { formatTk } from '@/lib/format';
import { useMyPayments, usePayRide } from '../hooks';
import { PaymentStatusBadge } from './payment-status-badge';

/**
 * How the fare of my seat is paid: cash to the driver, unless I pay it by bKash before the drop-off.
 * Pressing the button twice opens the same checkout (the API keeps one open payment per seat).
 */
export function SeatPayment({ rideId, seatId, fareTk }: { rideId: number; seatId: number; fareTk: number | undefined }) {
  const payments = useMyPayments(1, 20);
  const pay = usePayRide(rideId);
  const ofSeat = payments.data?.items.filter((payment) => payment.ridePassengerId === seatId) ?? [];
  const paid = ofSeat.find((payment) => payment.status === 'SUCCEEDED');
  const Icon = paid ? Smartphone : Banknote;

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Icon className="mt-0.5 size-4 shrink-0 text-teal-700" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {paid ? `${formatTk(paid.amountTk)} paid by bKash` : `Pay ${formatTk(fareTk)} in cash, or by bKash now`}
            </p>
            <p className="text-xs text-slate-500">
              {paid ? 'Pay the driver nothing. If you cancel before pickup, it comes back to you.' : 'The fare is locked either way.'}
            </p>
          </div>
        </div>
        {paid ? (
          <PaymentStatusBadge status={paid.status} />
        ) : (
          <Button variant="secondary" size="sm" loading={pay.isPending || pay.isSuccess} disabled={payments.isPending} onClick={() => pay.mutate()}>
            Pay with bKash
          </Button>
        )}
      </div>
      <ErrorAlert error={pay.error} title="The payment did not start" />
    </div>
  );
}
