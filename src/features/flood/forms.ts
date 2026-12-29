import * as z from 'zod/mini';
import { text } from '@/lib/forms/fields';
import { FLOOD_DEPTHS, FLOOD_WHERE_MAX } from './types';

/** Reporting deep water. The API takes one note, so floodNote() puts the two answers into it. */
export const floodForm = z.object({
  // Nothing is chosen when the form opens.
  depth: z.pipe(z.string(), z.enum(FLOOD_DEPTHS, 'Choose how deep it is')),
  where: text(FLOOD_WHERE_MAX).check(z.trim()),
});
