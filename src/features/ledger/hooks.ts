'use client';

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CursorPage } from '@/lib/api/client';
import {
  confirmPayment,
  getDriverEarnings,
  getPayment,
  getRiderBalance,
  listMyPayments,
  listPayments,
  listReconciliations,
  refundPayment,
  resolveRefund,
  runReconciliation,
  settleDues,
  startRidePayment,
} from './api';
import type { CheckoutHint, Payment, PaymentFilters, RefundInput, ResolveRefundInput } from './types';

export const ledgerKeys = {
  all: ['ledger'] as const,
  mine: (page: number, limit: number) => ['ledger', 'payments', 'my', page, limit] as const,
  returned: (providerRef: string) => ['ledger', 'payments', 'returned', providerRef] as const,
  list: (filters: PaymentFilters) => ['ledger', 'payments', 'list', filters] as const,
  payment: (id: number) => ['ledger', 'payments', 'one', id] as const,
  reconciliations: ['ledger', 'reconciliations'] as const,
  balance: ['ledger', 'balance'] as const,
  earnings: ['ledger', 'earnings'] as const,
};

export function useMyPayments(page = 1, limit = 10, enabled = true) {
  return useQuery({
    queryKey: ledgerKeys.mine(page, limit),
    queryFn: () => listMyPayments(page, limit),
    enabled,
    placeholderData: keepPreviousData,
  });
}

const nextCursor = (page: CursorPage<unknown>) => page.nextCursor;

export function useRiderBalance() {
  return useInfiniteQuery({
    queryKey: ledgerKeys.balance,
    queryFn: ({ pageParam }) => getRiderBalance(pageParam ?? undefined),
    initialPageParam: null as number | null,
    getNextPageParam: nextCursor,
  });
}

export function useDriverEarnings() {
  return useInfiniteQuery({
    queryKey: ledgerKeys.earnings,
    queryFn: ({ pageParam }) => getDriverEarnings(pageParam ?? undefined),
    initialPageParam: null as number | null,
    getNextPageParam: nextCursor,
  });
}

/** Starts a payment and leaves for its checkout; the provider sends the payer to /payments/return. */
export function useCheckout(start: () => Promise<Payment>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: start,
    onSuccess: (payment) => {
      if (payment.checkoutUrl) window.location.assign(payment.checkoutUrl);
    },
    // "This seat is already paid": show the payment instead of the button.
    onError: () => queryClient.invalidateQueries({ queryKey: ledgerKeys.all }),
  });
}

export const usePayRide = (rideId: number) => useCheckout(() => startRidePayment(rideId));
export const useSettleDues = () => useCheckout(settleDues);

const RETURN_POLL_MS = 4_000;

/**
 * The payment the checkout sent the payer back for: found by the provider's id, then confirmed, and
 * asked for again while the provider has not finished. null: not a payment of this user.
 */
export function useReturnedPayment(providerRef: string | null, hint: CheckoutHint | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ledgerKeys.returned(providerRef ?? ''),
    enabled: enabled && providerRef !== null,
    queryFn: async () => {
      const mine = await listMyPayments(1, 50);
      const payment = mine.items.find((item) => item.providerRef === providerRef) ?? null;
      return payment?.status === 'PENDING' ? confirmPayment(payment.id, hint) : payment;
    },
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? RETURN_POLL_MS : false),
  });
}

export function usePayments(filters: PaymentFilters) {
  return useQuery({
    queryKey: ledgerKeys.list(filters),
    queryFn: () => listPayments(filters),
    placeholderData: keepPreviousData,
  });
}

export function usePayment(id: number) {
  return useQuery({ queryKey: ledgerKeys.payment(id), queryFn: () => getPayment(id) });
}

export function useRefundPayment(paymentId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RefundInput) => refundPayment(paymentId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ledgerKeys.all }),
  });
}

export function useResolveRefund() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ refundId, ...input }: ResolveRefundInput & { refundId: number }) => resolveRefund(refundId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ledgerKeys.all }),
  });
}

export function useReconciliations() {
  return useQuery({ queryKey: ledgerKeys.reconciliations, queryFn: listReconciliations });
}

export function useRunReconciliation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: runReconciliation,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ledgerKeys.reconciliations }),
  });
}
