import * as z from 'zod/mini';
import { RATING_COMMENT_MAX, ratingComment } from './types';

/** Rating a person after a trip (bhorsha/src/modules/trips/dto/create-rating.dto.ts). */
export const ratingForm = z
  .object({
    stars: z.number().check(z.gte(1, 'Choose 1 to 5 stars'), z.lte(5, 'Choose 1 to 5 stars')),
    tags: z.array(z.string()),
    comment: z.string().check(z.trim()),
  })
  .check(z.refine((rating) => (ratingComment(rating) ?? '').length <= RATING_COMMENT_MAX, { error: `Use at most ${RATING_COMMENT_MAX} letters`, path: ['comment'] }));
