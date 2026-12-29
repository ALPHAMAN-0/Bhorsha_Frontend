import * as z from 'zod/mini';
import { decimal, text } from '@/lib/forms/fields';
import { CLAIM_MAX_TK, TEXT_MAX } from './types';

/** Reporting a problem, with the rules of the trust module (bhorsha/src/modules/trust/cases.service.ts). */

const description = text(TEXT_MAX).check(z.trim());
const noAmount = z.pipe(
  z.string(),
  z.transform(() => undefined),
);

/** The API needs an amount for an overcharge, and refuses one for anything else. */
export const reportForm = {
  OVERCHARGE: z.object({ description, amount: decimal(0.01, 'Type more than Tk 0', CLAIM_MAX_TK, 'This is too much for one ride') }),
  OTHER: z.object({ description, amount: noAmount }),
};
