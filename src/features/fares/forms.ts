import * as z from 'zod/mini';
import { decimal } from '@/lib/forms/fields';
import { legalLimit } from './fares';
import type { FareRule } from './types';

/** The largest amount the API can store (common/money.ts). */
const MAX_TK = Math.floor(Number.MAX_SAFE_INTEGER / 100);

/** The rules of UpdateFareRuleDto, and the two legal limits of this vehicle type. */
export const fareForm = (rule: Pick<FareRule, 'ceilingBaseTk' | 'ceilingPerKmTk'>) =>
  z.object({
    baseTk: decimal(0.01, 'Type more than 0', rule.ceilingBaseTk, legalLimit(rule.ceilingBaseTk)),
    perKmTk: decimal(0.01, 'Type more than 0', rule.ceilingPerKmTk, legalLimit(rule.ceilingPerKmTk)),
    shareDiscountPercent: decimal(0.01, 'Type more than 0', 99.99, 'Type less than 100'),
    perMinTk: decimal(0, 'Type 0 or more', MAX_TK, 'This is too much'),
  });
