import { z } from 'zod';

export const REPORT_REASONS = [
  'Unsafe driving',
  'Asked for extra money',
  'Rude behaviour',
  'Lost something in the car',
  'Something else',
] as const;

export const riderReportSchema = z.object({
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(4000, 'Use 4,000 characters or fewer.'),
});
