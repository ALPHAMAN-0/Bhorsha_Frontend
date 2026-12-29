import { describe, expect, it } from 'vitest';
import {
  PHONE_BD_PATTERN,
  appealSchema,
  bookingSchema,
  emergencyContactSchema,
  floodReportSchema,
  paymentSchema,
  ratingSchema,
  reportProblemSchema,
  zodFieldErrors,
} from '../schemas';

const validBooking = {
  pickup: { label: 'Road 11, Banani', lat: 23.7907, lng: 90.406 },
  dropoff: { label: 'Gulshan 2 Circle', lat: 23.7925, lng: 90.4078 },
  distanceKm: 6.4,
  vehicleType: 'CAR' as const,
  rideOption: 'SOLO' as const,
};

describe('bookingSchema', () => {
  it('accepts solo, shared and women-only car bookings', () => {
    for (const rideOption of ['SOLO', 'SHARED', 'WOMEN_ONLY'] as const) {
      expect(bookingSchema.safeParse({ ...validBooking, rideOption }).success).toBe(true);
    }
  });

  it('accepts a solo bike and a shared CNG', () => {
    expect(
      bookingSchema.safeParse({ ...validBooking, vehicleType: 'BIKE', rideOption: 'SOLO' }).success,
    ).toBe(true);
    expect(
      bookingSchema.safeParse({ ...validBooking, vehicleType: 'CNG', rideOption: 'SHARED' }).success,
    ).toBe(true);
  });

  it('rejects shared and women-only bike bookings on the rideOption field', () => {
    for (const rideOption of ['SHARED', 'WOMEN_ONLY'] as const) {
      const result = bookingSchema.safeParse({ ...validBooking, vehicleType: 'BIKE', rideOption });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(zodFieldErrors(result.error).rideOption).toMatch(/one passenger/i);
      }
    }
  });

  it('rejects pickup and drop-off at the same coordinates', () => {
    const result = bookingSchema.safeParse({ ...validBooking, dropoff: { ...validBooking.pickup } });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(zodFieldErrors(result.error).dropoff).toMatch(/same place/i);
    }
  });

  it('allows nearby but different pickup and drop-off points', () => {
    const result = bookingSchema.safeParse({
      ...validBooking,
      dropoff: { label: 'Banani 11 corner', lat: 23.791, lng: 90.4062 },
      distanceKm: 0.5,
    });
    expect(result.success).toBe(true);
  });

  it('enforces the minimum and maximum trip distance', () => {
    expect(bookingSchema.safeParse({ ...validBooking, distanceKm: 0.49 }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...validBooking, distanceKm: 0.5 }).success).toBe(true);
    expect(bookingSchema.safeParse({ ...validBooking, distanceKm: 200 }).success).toBe(true);
    expect(bookingSchema.safeParse({ ...validBooking, distanceKm: 200.1 }).success).toBe(false);
  });

  it('rejects blank place labels and trims valid labels', () => {
    const blank = bookingSchema.safeParse({
      ...validBooking,
      pickup: { ...validBooking.pickup, label: ' ' },
    });
    expect(blank.success).toBe(false);

    const padded = bookingSchema.safeParse({
      ...validBooking,
      pickup: { ...validBooking.pickup, label: '  Banani  ' },
    });
    expect(padded.success).toBe(true);
    if (padded.success) expect(padded.data.pickup.label).toBe('Banani');
  });

  it('rejects coordinates outside the valid latitude and longitude ranges', () => {
    expect(
      bookingSchema.safeParse({
        ...validBooking,
        pickup: { ...validBooking.pickup, lat: 91 },
      }).success,
    ).toBe(false);
    expect(
      bookingSchema.safeParse({
        ...validBooking,
        dropoff: { ...validBooking.dropoff, lng: -181 },
      }).success,
    ).toBe(false);
  });
});

describe('floodReportSchema', () => {
  it('accepts every water level used by the report flood page', () => {
    for (const waterLevel of ['ANKLE_DEEP', 'KNEE_DEEP', 'ROAD_CLOSED'] as const) {
      expect(
        floodReportSchema.safeParse({ road: 'Mirpur Road, near Technical', waterLevel, lat: 23.778, lng: 90.365 }).success,
      ).toBe(true);
    }
  });

  it('accepts an optional note with required coordinates', () => {
    const result = floodReportSchema.safeParse({
      road: 'Mirpur Road',
      waterLevel: 'KNEE_DEEP',
      note: 'Water is rising near the bus stop.',
      lat: 23.778,
      lng: 90.365,
    });
    expect(result.success).toBe(true);
  });

  it('rejects a road name that is too short or too long', () => {
    expect(floodReportSchema.safeParse({ road: 'Rd', waterLevel: 'ANKLE_DEEP', lat: 23.778, lng: 90.365 }).success).toBe(false);
    expect(
      floodReportSchema.safeParse({ road: 'R'.repeat(121), waterLevel: 'ANKLE_DEEP', lat: 23.778, lng: 90.365 }).success,
    ).toBe(false);
  });

  it('rejects a note longer than 500 characters', () => {
    const result = floodReportSchema.safeParse({
      road: 'Mirpur Road',
      waterLevel: 'ROAD_CLOSED',
      lat: 23.778,
      lng: 90.365,
      note: 'x'.repeat(501),
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(zodFieldErrors(result.error).note).toMatch(/500/);
  });

  it('rejects a flood report without coordinates', () => {
    expect(
      floodReportSchema.safeParse({ road: 'Mirpur Road', waterLevel: 'KNEE_DEEP' }).success,
    ).toBe(false);
  });

  it('rejects an unknown water level', () => {
    expect(
      floodReportSchema.safeParse({ road: 'Mirpur Road', waterLevel: 'WAIST_DEEP', lat: 23.778, lng: 90.365 }).success,
    ).toBe(false);
  });
});

describe('emergencyContactSchema', () => {
  it('accepts Bangladeshi mobile numbers in international format', () => {
    for (const phone of ['+8801712345678', '+8801812345678', '+8801912345678', '+8801312345678']) {
      expect(PHONE_BD_PATTERN.test(phone)).toBe(true);
      expect(emergencyContactSchema.safeParse({ name: 'Salma Hossain', phone }).success).toBe(true);
    }
  });

  it('rejects local format, short numbers and invalid operator prefixes', () => {
    for (const phone of ['01712345678', '+880171234567', '+8801212345678', '+88017123456789', '']) {
      expect(emergencyContactSchema.safeParse({ name: 'Salma Hossain', phone }).success).toBe(false);
    }
  });

  it('reports the phone error beside the phone field', () => {
    const result = emergencyContactSchema.safeParse({ name: 'Salma Hossain', phone: '01712345678' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(zodFieldErrors(result.error).phone).toMatch(/Bangladeshi number/i);
    }
  });

  it('trims the name and relation', () => {
    const result = emergencyContactSchema.safeParse({
      name: '  Salma Hossain  ',
      phone: '+8801712345678',
      relation: '  Sister  ',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('Salma Hossain');
      expect(result.data.relation).toBe('Sister');
    }
  });

  it('rejects a one-letter name and an over-long relation', () => {
    expect(
      emergencyContactSchema.safeParse({ name: 'S', phone: '+8801712345678' }).success,
    ).toBe(false);
    expect(
      emergencyContactSchema.safeParse({
        name: 'Salma Hossain',
        phone: '+8801712345678',
        relation: 'x'.repeat(41),
      }).success,
    ).toBe(false);
  });
});

describe('rating, payment, report and appeal schemas', () => {
  it('accepts star ratings from 1 to 5 only', () => {
    for (const score of [1, 2, 3, 4, 5]) {
      expect(ratingSchema.safeParse({ score, chips: [] }).success).toBe(true);
    }
    for (const score of [0, 6, 4.5]) {
      expect(ratingSchema.safeParse({ score, chips: [] }).success).toBe(false);
    }
  });

  it('limits rating chips and comment length', () => {
    expect(
      ratingSchema.safeParse({ score: 4, chips: ['Safe driving', 'Clean car', 'On time', 'Polite'] })
        .success,
    ).toBe(true);
    expect(
      ratingSchema.safeParse({ score: 4, chips: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }).success,
    ).toBe(false);
    expect(
      ratingSchema.safeParse({ score: 4, chips: [], comment: 'x'.repeat(501) }).success,
    ).toBe(false);
  });

  it('accepts only cash and bKash payment methods', () => {
    expect(paymentSchema.safeParse({ method: 'CASH' }).success).toBe(true);
    expect(paymentSchema.safeParse({ method: 'BKASH' }).success).toBe(true);
    expect(paymentSchema.safeParse({ method: 'CARD' }).success).toBe(false);
  });

  it('requires a written note for the something-else report category', () => {
    expect(reportProblemSchema.safeParse({ category: 'EXTRA_MONEY', rideId: 37 }).success).toBe(true);
    expect(reportProblemSchema.safeParse({ category: 'SOMETHING_ELSE' }).success).toBe(false);
    expect(
      reportProblemSchema.safeParse({
        category: 'SOMETHING_ELSE',
        note: 'The driver stopped twice without a reason.',
      }).success,
    ).toBe(true);
  });

  it('requires a positive strike id and a clear appeal reason', () => {
    expect(appealSchema.safeParse({ strikeId: 5, reason: 'Traffic made me late' }).success).toBe(true);
    expect(appealSchema.safeParse({ strikeId: 0, reason: 'Traffic made me late' }).success).toBe(false);
    expect(appealSchema.safeParse({ strikeId: 5, reason: 'Late' }).success).toBe(false);
  });
});

describe('zodFieldErrors', () => {
  it('keeps the first message for each field', () => {
    const result = emergencyContactSchema.safeParse({ name: 'S', phone: 'bad' });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = zodFieldErrors(result.error);
      expect(Object.keys(errors).sort()).toEqual(['name', 'phone']);
      expect(errors.name).toBeTruthy();
      expect(errors.phone).toBeTruthy();
    }
  });
});
