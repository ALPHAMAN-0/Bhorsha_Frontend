import * as z from 'zod/mini';
import { ApiError } from '@/lib/api/errors';
import { decimal } from '@/lib/forms/fields';
import { about } from '@/lib/forms/refused-fields';
import { formatTk } from '@/lib/format';
import { FARE_FIELDS, type FareRule } from './types';

/** The largest amount the API can store (common/money.ts). */
const MAX_TK = Math.floor(Number.MAX_SAFE_INTEGER / 100);

const legalLimit = (max: number) => `The legal limit is ${formatTk(max)}`;

/** The rules of UpdateFareRuleDto, and the two legal limits of this vehicle type. */
export const fareForm = (rule: Pick<FareRule, 'ceilingBaseTk' | 'ceilingPerKmTk'>) =>
  z.object({
    baseTk: decimal(0.01, 'Type more than 0', rule.ceilingBaseTk, legalLimit(rule.ceilingBaseTk)),
    perKmTk: decimal(0.01, 'Type more than 0', rule.ceilingPerKmTk, legalLimit(rule.ceilingPerKmTk)),
    shareDiscountPercent: decimal(0.01, 'Type more than 0', 99.99, 'Type less than 100'),
    perMinTk: decimal(0, 'Type 0 or more', MAX_TK, 'This is too much'),
  });

/** The API says which prices are above their limit in a 409, with details [{ field, max }]. */
export function overTheLimit(refusal: unknown): unknown {
  if (!(refusal instanceof ApiError) || refusal.status !== 409 || !Array.isArray(refusal.details)) return refusal;
  const limits = (refusal.details as Array<{ field?: unknown; max?: unknown }>).filter(
    (one): one is { field: string; max: number } => FARE_FIELDS.some((field) => field === one.field) && typeof one.max === 'number',
  );
  if (limits.length === 0) return refusal;
  return about(refusal, Object.fromEntries(limits.map(({ field, max }) => [field, legalLimit(max)])));
}
