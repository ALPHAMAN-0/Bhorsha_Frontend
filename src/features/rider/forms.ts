import * as z from 'zod/mini';
import { isSamePlace, TRIP_KM } from '@/features/trips/selection';
import { VEHICLE_TYPES } from '@/features/trips/types';
import { RIDE_OPTIONS } from './types';

/** Booking a ride, with the rules of the trips module (bhorsha/src/modules/trips/dto/create-ride.dto.ts). */

const place = z.object({
  label: z.string(),
  lat: z.number().check(z.gte(-90), z.lte(90)),
  lng: z.number().check(z.gte(-180), z.lte(180)),
});

/** One end of the trip. The page starts without one. */
const end = (missing: string) =>
  z.pipe(
    z.nullable(place),
    z.transform((value, ctx) => {
      if (value) return value;
      ctx.issues.push({ code: 'custom', message: missing, input: value });
      return z.NEVER;
    }),
  );

export const bookingForm = z
  .object({
    pickup: end('Choose where the driver meets you'),
    dropoff: end('Choose where you go'),
    distanceKm: z.number().check(z.gte(TRIP_KM.min, 'This is too short for a ride'), z.lte(TRIP_KM.max, `A ride can be at most ${TRIP_KM.max} km`)),
    vehicle: z.enum(VEHICLE_TYPES, 'Choose a vehicle'),
    option: z.enum(RIDE_OPTIONS, 'Choose how you ride'),
  })
  .check(
    z.refine((trip) => !isSamePlace(trip), { error: 'Pickup and drop-off are the same place', path: ['dropoff'] }),
    z.refine(({ vehicle, option }) => vehicle !== 'BIKE' || option === 'SOLO', { error: 'A bike takes one person, so it cannot be shared', path: ['option'] }),
  );
