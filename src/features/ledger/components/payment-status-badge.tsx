import { StatusBadge } from '@/components/ui/badge';
import type { PaymentStatus } from '../types';

/** The status in a payer's words: money that arrived is "Paid". */
export const PAYMENT_STATUS: Record<PaymentStatus, string> = {
  PENDING: 'Waiting for bKash',
  SUCCEEDED: 'Paid',
  FAILED: 'Not paid',
  EXPIRED: 'Expired',
  REFUNDED: 'Refunded',
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <StatusBadge status={status} label={PAYMENT_STATUS[status]} />;
}
