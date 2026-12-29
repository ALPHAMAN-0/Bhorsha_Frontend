import * as z from 'zod/mini';
import { DAY_MS, dhakaDay, validDay } from '@/features/ops/dates';
import { decimal, optional, reason, recordNumber, text } from '@/lib/forms/fields';
import { formatTk } from '@/lib/format';
import { PORTAL_NOTE_MAX, REFUND_ID_MAX, REFUND_REASON_MAX } from './types';

/** RefundPaymentDto, and what is left of this payment. */
export const refundForm = (refundable: number) =>
  z.object({
    amountTk: decimal(0.01, 'Type more than 0', refundable, `At most ${formatTk(refundable)} can still be refunded`),
    reason: reason(3, REFUND_REASON_MAX),
    caseId: optional(recordNumber),
  });

/** ResolveRefundDto: what the bKash merchant portal shows. */
export const resolveForm = z.object({
  status: z.enum(['SUCCEEDED', 'FAILED']),
  refundTrxId: optional(text(REFUND_ID_MAX)),
  note: reason(3, PORTAL_NOTE_MAX),
});

/** The API checks a day of the last two years again, up to today. */
const YEARS = 2;
export const checkDayForm = z.object({
  date: z.string().check(
    z.refine((day) => validDay(day) !== undefined, { error: 'Choose a day', abort: true }),
    z.refine((day) => day <= dhakaDay(), 'This day has not begun yet'),
    z.refine((day) => day >= dhakaDay(Date.now() - YEARS * 366 * DAY_MS), `Choose a day from the last ${YEARS} years`),
  ),
});
