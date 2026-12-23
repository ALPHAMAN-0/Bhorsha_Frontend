import { StatusBadge } from '@/components/ui/badge';
import type { PaymentStatus } from '../types';

/** The status in a payer's words: money that arrived is "Paid". */
const LABEL: Partial<Record<PaymentStatus, string>> = { PENDING: 'Waiting for bKash', SUCCEEDED: 'Paid', FAILED: 'Not paid' };

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <StatusBadge status={status} label={LABEL[status]} />;
}
