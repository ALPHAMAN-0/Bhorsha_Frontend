/** Mirrors the backend's ledger module (bhorsha/src/modules/ledger/payment-views.ts). Money is in Tk. */

export const PAYMENT_STATUSES = ['PENDING', 'SUCCEEDED', 'FAILED', 'EXPIRED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_PURPOSES = ['RIDE_FARE', 'DRIVER_DUES'] as const;
export type PaymentPurpose = (typeof PAYMENT_PURPOSES)[number];

export type RefundStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED';

/** The largest lengths in RefundPaymentDto and ResolveRefundDto. */
export const REFUND_REASON_MAX = 300;
export const PORTAL_NOTE_MAX = 200;
export const REFUND_ID_MAX = 100;

export interface Refund {
  id: number;
  paymentId: number;
  amountTk: number;
  reason: string;
  caseId: number | null;
  status: RefundStatus;
  /** The fare had already been shared out: the driver and the commission give it back. */
  afterSettlement: boolean;
  providerRefundRef: string | null;
  failureReason: string | null;
  requestedBy: number | null;
  createdAt: string;
  completedAt: string | null;
}

export interface Payment {
  id: number;
  purpose: PaymentPurpose;
  status: PaymentStatus;
  amountTk: number;
  refundedTk: number;
  provider: string;
  /** Where to pay; only while the payment is PENDING. */
  checkoutUrl: string | null;
  /** The provider's payment id: the `paymentID` on the return address. */
  providerRef: string | null;
  providerTrxId: string | null;
  payerUserId: number;
  ridePassengerId: number | null;
  failureReason: string | null;
  expiresAt: string;
  createdAt: string;
  completedAt: string | null;
  refunds: Refund[];
}

/** What the checkout said on the return address. Only a hint: the API asks the provider itself. */
export type CheckoutHint = 'success' | 'failure' | 'cancel';

export type RefundInput = { amountTk: number; reason: string; caseId?: number };
export type ResolveRefundInput = { status: 'SUCCEEDED' | 'FAILED'; refundTrxId?: string; note: string };
export type PaymentFilters = { page: number; limit: number; status?: PaymentStatus; purpose?: PaymentPurpose };

/** One line of a user's own accounts. Positive: in their favour. */
export interface LedgerEntry {
  id: number;
  transferId: number;
  kind: string;
  account: string;
  amountTk: number;
  ridePassengerId: number | null;
  paymentIntentId: number | null;
  memo: string | null;
  createdAt: string;
}

/** GET /riders/me/balance */
export interface RiderBalance {
  /** Change a driver could not give; pays part of the next cash fare, never paid out. */
  creditTk: number;
  /** Cancellation fees the next driver collects with the cash fare. */
  feesOwedTk: number;
  entries: LedgerEntry[];
}

/** GET /drivers/me/earnings */
export interface DriverEarnings {
  /** Commission on cash fares the driver owes. */
  duesTk: number;
  /** What the platform owes the driver. */
  earningsTk: number;
  /** Positive: the platform owes the driver. */
  netTk: number;
  duesLimitTk: number;
  canGoOnline: boolean;
  rideEarnings: {
    periodFrom: string | null;
    periodTo: string | null;
    cancellationFeesEarnedTk: number;
    cancellationFeeCount: number;
    cashFaresCollectedTk: number;
    cashRideCount: number;
    cashCommissionTk: number;
    jamProtectionTk: number;
    netCashEarningsTk: number;
  };
  entries: LedgerEntry[];
}

/** What the nightly check found wrong (ledger/payment-reconciliation.service.ts). */
export interface PaymentMismatch {
  type: string;
  paymentId: number | null;
  refundId?: number;
  detail: string;
}

/** The check of one Dhaka day's payments against bKash and the ledger. */
export interface Reconciliation {
  id: number;
  /** YYYY-MM-DD */
  date: string;
  status: 'RUNNING' | 'DONE' | 'FAILED';
  paymentsChecked: number;
  mismatchCount: number;
  mismatches: PaymentMismatch[];
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
}
