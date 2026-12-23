import { api, type Query } from '@/lib/api/client';
import type {
  CheckoutHint,
  DriverEarnings,
  Payment,
  PaymentFilters,
  Reconciliation,
  Refund,
  RefundInput,
  ResolveRefundInput,
  RiderBalance,
} from './types';

/** Starts paying my fare (or returns the checkout that is already open). */
export const startRidePayment = (rideId: number) => api.post<Payment>(`/rides/${rideId}/payment`);
export const settleDues = () => api.post<Payment>('/drivers/me/dues/settle', {});
export const confirmPayment = (id: number, status?: CheckoutHint) => api.post<Payment>(`/payments/${id}/confirm`, { status });

export const listMyPayments = (page: number, limit: number) => api.page<Payment>('/payments/my', { page, limit });
export const getRiderBalance = (cursor?: number) => api.cursor<RiderBalance>('/riders/me/balance', { cursor, limit: 20 });
export const getDriverEarnings = (cursor?: number) => api.cursor<DriverEarnings>('/drivers/me/earnings', { cursor, limit: 20 });

/** Support and Admin. */
export const listPayments = (filters: PaymentFilters) => api.page<Payment>('/payments', filters as Query);
export const getPayment = (id: number) => api.get<Payment>(`/payments/${id}`);
export const refundPayment = (id: number, input: RefundInput) => api.post<Refund>(`/payments/${id}/refund`, input);
/** Admin: records what the bKash merchant portal shows for a refund that was left unclear. */
export const resolveRefund = (refundId: number, input: ResolveRefundInput) =>
  api.post<Refund>(`/payments/refunds/${refundId}/resolve`, input);

export const listReconciliations = () => api.get<Reconciliation[]>('/payments/reconciliations');
/** Admin: checks one Dhaka day (YYYY-MM-DD) again now. */
export const runReconciliation = (date: string) => api.post<Reconciliation>('/payments/reconciliations', { date });
