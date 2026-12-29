import { api } from '@/lib/api/client';
import { whenAwake } from '@/lib/api/wake';
import type {
  CheckoutHint,
  DriverEarnings,
  Payment,
  Reconciliation,
  Refund,
  RefundInput,
  ResolveRefundInput,
  RiderBalance,
} from './types';

/** Starts paying my fare (or returns the checkout that is already open). */
export const startRidePayment = (rideId: number) => api.post<Payment>(`/rides/${rideId}/payment`);
export const settleDues = () => api.post<Payment>('/drivers/me/dues/settle', {});
/** The payer has already decided at bKash, and a second confirmation changes nothing. So this waits for a sleeping API like a read. */
export const confirmPayment = (id: number, status?: CheckoutHint) =>
  whenAwake(() => api.post<Payment>(`/payments/${id}/confirm`, { status }));

export const listMyPayments = (page: number, limit: number) => api.page<Payment>('/payments/my', { page, limit });
export const getRiderBalance = (cursor?: number) => api.cursor<RiderBalance>('/riders/me/balance', { cursor, limit: 20 });
export const getDriverEarnings = (cursor?: number) => api.cursor<DriverEarnings>('/drivers/me/earnings', { cursor, limit: 20 });

/** Support and Admin. */
export const refundPayment = (id: number, input: RefundInput) => api.post<Refund>(`/payments/${id}/refund`, input);
/** Admin: records what the bKash merchant portal shows for a refund that was left unclear. */
export const resolveRefund = (refundId: number, input: ResolveRefundInput) =>
  api.post<Refund>(`/payments/refunds/${refundId}/resolve`, input);

/** Admin: checks one Dhaka day (YYYY-MM-DD) again now. */
export const runReconciliation = (date: string) => api.post<Reconciliation>('/payments/reconciliations', { date });
