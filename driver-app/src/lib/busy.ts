import type { Ride } from './types';

const HOUR_MS = 3_600_000;
/** Bangladesh is UTC+6 all year. */
const DHAKA_HOURS = 6;
const SLOT_HOURS = 4;

export interface TimeOfDay {
  /** "4 pm": when it starts. */
  label: string;
  /** "4 pm to 8 pm". */
  words: string;
  rides: number;
}

function hourWords(hour: number): string {
  return `${hour % 12 || 12} ${hour % 24 < 12 ? 'am' : 'pm'}`;
}

/** How many finished rides were asked for in each four hours of the Dhaka day. */
export function timesOfDay(rides: Ride[], from?: string): TimeOfDay[] {
  const since = from ? Date.parse(from) : 0;
  const slots = rides
    .filter((ride) => ride.status === 'COMPLETED' && ride.created_at)
    .map((ride) => Date.parse(ride.created_at ?? ''))
    .filter((askedAt) => askedAt >= since)
    .map((askedAt) =>
      Math.floor(((askedAt / HOUR_MS + DHAKA_HOURS) % 24) / SLOT_HOURS),
    );
  return Array.from({ length: 24 / SLOT_HOURS }, (_, i) => {
    const start = i * SLOT_HOURS;
    return {
      label: hourWords(start),
      words: `${hourWords(start)} to ${hourWords(start + SLOT_HOURS)}`,
      rides: slots.filter((slot) => slot === i).length,
    };
  });
}

/** The time with the most rides, the earlier one when two are equal. */
export function busiest(times: TimeOfDay[]): number {
  const counts = times.map((time) => time.rides);
  return counts.indexOf(Math.max(...counts));
}
