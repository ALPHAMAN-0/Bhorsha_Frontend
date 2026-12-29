import * as z from 'zod/mini';

/** VerifyDriverDto: a refusal needs a reason of 1 to 1,000 letters. */
export const REASON_MAX = 1000;

export const decideForm = z
  .object({
    verification: z.enum(['VERIFIED', 'REJECTED'], 'Choose one'),
    rejectionReason: z.string().check(z.trim(), z.maxLength(REASON_MAX, 'Use at most 1,000 letters')),
  })
  .check(
    z.refine(({ verification, rejectionReason }) => verification === 'VERIFIED' || rejectionReason.length > 0, {
      path: ['rejectionReason'],
      error: 'Write the reason: the driver sees it',
    }),
  );
