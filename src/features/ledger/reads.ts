import type { Page, Query } from '@/lib/api/client';
import type { Read } from '@/lib/api/read';
import type { Payment, PaymentFilters, Reconciliation } from './types';

/** All of these for Support Officers and Admins. */
export const paymentsRead = (filters: PaymentFilters): Read<Page<Payment>> => ({
  queryKey: ['ledger', 'payments', 'list', filters],
  load: (api) => api.page('/payments', filters as Query),
});

export const paymentRead = (id: number): Read<Payment> => ({
  queryKey: ['ledger', 'payments', 'one', id],
  load: (api) => api.get(`/payments/${id}`),
});

export const reconciliationsRead: Read<Reconciliation[]> = {
  queryKey: ['ledger', 'reconciliations'],
  load: (api) => api.get('/payments/reconciliations'),
};
