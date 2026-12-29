import * as z from 'zod/mini';
import { DAY_MS, dhakaDay, validDay } from '@/features/ops/dates';
import { ApiError } from '@/lib/api/errors';
import { decimal, optional, reason, recordNumber, text } from '@/lib/forms/fields';
import { about } from '@/lib/forms/refused-fields';
import { formatTk } from '@/lib/format';

export const REFUND_REASON_MAX = 300;
export const PORTAL_NOTE_MAX = 200;
export const REFUND_ID_MAX = 100;

/** RefundPaymentDto, and what is left of this payment. */
export const refundForm = (refundable: number) =>
  z.object({
    amountTk: decimal(0.01, 'Type more than 0', refundable, `At most ${formatTk(refundable)} can still be refunded`),
    reason: reason(3, REFUND_REASON_MAX),
    caseId: optional(recordNumber),
  });

/** Somebody else refunded a part in the meantime: the API says in a 409 how much is left. */
export const overTheRest = (refusal: unknown): unknown =>
  refusal instanceof ApiError && refusal.status === 409 && refusal.message.startsWith('At most Tk ')
    ? about(refusal, { amountTk: refusal.message })
    : refusal;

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
