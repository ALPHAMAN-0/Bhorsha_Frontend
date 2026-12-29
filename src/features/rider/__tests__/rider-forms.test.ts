import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { floodForm } from '@/features/flood/forms';
import { FLOOD_DEPTHS, FLOOD_WHERE_MAX, floodNote } from '@/features/flood/types';
import { ratingForm } from '@/features/trips/forms';
import { RATING_COMMENT_MAX, ratingComment } from '@/features/trips/types';
import { bookingForm } from '../forms';

/** The message beside each field, or null when the form may be sent. */
function problems(schema: z.ZodMiniType, input: unknown): Record<string, string> | null {
  const result = z.safeParse(schema, input);
  if (result.success) return null;
  return Object.fromEntries(result.error.issues.map(({ path, message }) => [String(path[0]), message]).reverse());
}

describe('booking', () => {
  const booking = {
    pickup: { label: 'Road 11, Banani', lat: 23.7907, lng: 90.406 },
    dropoff: { label: 'Gulshan 2 Circle', lat: 23.7925, lng: 90.4178 },
    distanceKm: 6.4,
    vehicle: 'CAR',
    option: 'SOLO',
  };
  const wrong = (changes: object) => problems(bookingForm, { ...booking, ...changes });

  it('takes a car or a CNG alone, shared or for women only', () => {
    for (const vehicle of ['CAR', 'CNG']) for (const option of ['SOLO', 'SHARED', 'WOMEN_ONLY']) expect(wrong({ vehicle, option })).toBeNull();
  });

  it('takes a bike for one person only', () => {
    expect(wrong({ vehicle: 'BIKE' })).toBeNull();
    for (const option of ['SHARED', 'WOMEN_ONLY']) expect(wrong({ vehicle: 'BIKE', option })).toEqual({ option: 'A bike takes one person, so it cannot be shared' });
  });

  it('needs two different places', () => {
    expect(wrong({ pickup: null, dropoff: null })).toEqual({ pickup: 'Choose where the driver meets you', dropoff: 'Choose where you go' });
    expect(wrong({ dropoff: { ...booking.pickup, label: 'The same corner' } })).toEqual({ dropoff: 'Pickup and drop-off are the same place' });
  });

  it('takes the distances of the API: 0.5 to 100 km', () => {
    expect(wrong({ distanceKm: 0.5 })).toBeNull();
    expect(wrong({ distanceKm: 100 })).toBeNull();
    expect(wrong({ distanceKm: 0.49 })).toEqual({ distanceKm: 'This is too short for a ride' });
    expect(wrong({ distanceKm: 100.1 })).toEqual({ distanceKm: 'A ride can be at most 100 km' });
  });
});

describe('reporting deep water', () => {
  it('needs the depth, and the place in words only if the rider wants to add it', () => {
    for (const depth of FLOOD_DEPTHS) expect(problems(floodForm, { depth, where: '' })).toBeNull();
    expect(problems(floodForm, { depth: '', where: 'Under the flyover' })).toEqual({ depth: 'Choose how deep it is' });
    expect(problems(floodForm, { depth: 'WAIST', where: '' })).toEqual({ depth: 'Choose how deep it is' });
    expect(problems(floodForm, { depth: 'KNEE', where: 'x'.repeat(FLOOD_WHERE_MAX + 1) })).toHaveProperty('where');
  });

  it('puts both answers into the one note of the API, which takes 120 letters', () => {
    expect(floodNote({ depth: 'KNEE', where: '' })).toBe('Knee deep');
    expect(floodNote({ depth: 'CLOSED', where: 'Under the flyover' })).toMatch(/Under the flyover/);
    for (const depth of FLOOD_DEPTHS) expect(floodNote({ depth, where: 'x'.repeat(FLOOD_WHERE_MAX) }).length).toBeLessThanOrEqual(120);
  });
});

describe('rating a person', () => {
  const rating = { stars: 5, tags: [], comment: '' };

  it('needs 1 to 5 stars', () => {
    for (const stars of [1, 2, 3, 4, 5]) expect(problems(ratingForm, { ...rating, stars })).toBeNull();
    for (const stars of [0, 6]) expect(problems(ratingForm, { ...rating, stars })).toEqual({ stars: 'Choose 1 to 5 stars' });
  });

  it('puts the chips and the words into the one comment of the API', () => {
    expect(ratingComment(rating)).toBeUndefined();
    expect(ratingComment({ tags: ['On time', 'Polite'], comment: ' Thank you ' })).toBe('On time, Polite. Thank you');
    expect(problems(ratingForm, { ...rating, comment: 'x'.repeat(RATING_COMMENT_MAX) })).toBeNull();
    // With the chip it is too long.
    expect(problems(ratingForm, { ...rating, tags: ['Polite'], comment: 'x'.repeat(RATING_COMMENT_MAX) })).toEqual({ comment: 'Use at most 500 letters' });
  });
});
