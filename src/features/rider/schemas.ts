import { z } from 'zod';

export const PHONE_BD_PATTERN = /^\+8801[3-9]\d{8}$/;

const placeSchema = z.object({
  label: z.string().trim().min(2, 'Choose a place').max(200, 'Place name is too long'),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const bookingSchema = z
  .object({
    pickup: placeSchema,
    dropoff: placeSchema,
    distanceKm: z.number().min(0.5, 'Pickup and drop-off are too close').max(200, 'Trip distance is too large'),
    vehicleType: z.enum(['CAR', 'BIKE', 'CNG']),
    rideOption: z.enum(['SOLO', 'SHARED', 'WOMEN_ONLY']),
  })
  .refine((value) => Math.abs(value.pickup.lat - value.dropoff.lat) > 0.0001 || Math.abs(value.pickup.lng - value.dropoff.lng) > 0.0001, {
    message: 'Pickup and drop-off cannot be the same place',
    path: ['dropoff'],
  })
  .refine((value) => value.vehicleType !== 'BIKE' || value.rideOption === 'SOLO', {
    message: 'Bikes carry one passenger only and cannot be shared',
    path: ['rideOption'],
  });

export type BookingForm = z.infer<typeof bookingSchema>;

export const floodReportSchema = z.object({
  road: z.string().trim().min(3, 'Write the road name').max(120, 'Road name is too long'),
  waterLevel: z.enum(['ANKLE_DEEP', 'KNEE_DEEP', 'ROAD_CLOSED']),
  note: z.string().trim().max(500, 'Keep the note within 500 characters').optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
export type FloodReportForm = z.infer<typeof floodReportSchema>;

export const emergencyContactSchema = z.object({
  name: z.string().trim().min(2, 'Write the contact name').max(80, 'Name is too long'),
  phone: z.string().trim().regex(PHONE_BD_PATTERN, 'Use a Bangladeshi number like +8801712345678'),
  relationship: z.string().trim().max(40, 'Keep this within 40 characters').optional(),
});
export type EmergencyContactForm = z.infer<typeof emergencyContactSchema>;

export const REPORT_CATEGORIES = [
  'EXTRA_MONEY',
  'DROVE_TOO_FAST',
  'RUDE_OR_SHOUTING',
  'LEFT_PLANNED_ROUTE',
  'FELT_UNSAFE',
  'SOMETHING_ELSE',
] as const;

export const reportProblemSchema = z
  .object({
    category: z.enum(REPORT_CATEGORIES),
    rideId: z.number().int().positive().optional(),
    note: z.string().trim().max(500, 'Keep the note within 500 characters').optional(),
  })
  .refine((value) => value.category !== 'SOMETHING_ELSE' || Boolean(value.note && value.note.length >= 10), {
    message: 'Tell us what happened in at least 10 characters',
    path: ['note'],
  });
export type ReportProblemForm = z.infer<typeof reportProblemSchema>;

export const ratingSchema = z.object({
  score: z.number().int().min(1, 'Choose a star rating').max(5),
  chips: z.array(z.string().trim().min(1).max(40)).max(6),
  comment: z.string().trim().max(500, 'Keep the comment within 500 characters').optional(),
});
export type RatingForm = z.infer<typeof ratingSchema>;

export const paymentSchema = z.object({
  method: z.enum(['CASH', 'BKASH']),
});
export type PaymentForm = z.infer<typeof paymentSchema>;

export const appealSchema = z.object({
  strikeId: z.number().int().positive('Write the strike number'),
  reason: z.string().trim().min(10, 'Write at least 10 characters').max(500, 'Keep the appeal within 500 characters'),
});
export type AppealForm = z.infer<typeof appealSchema>;

/** First Zod message per top-level field, ready for inline form errors. */
export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
