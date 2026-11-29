import type { LatLng } from '@/lib/geo';

/**
 * Google Maps settings from .env. Next.js copies NEXT_PUBLIC_ values into the
 * browser code at build time, and only when they are written out in full like
 * this, so don't read them through a variable or destructure process.env.
 */
export const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';

/** Advanced markers (the pins) need a Map ID. Google's DEMO_MAP_ID works while developing. */
export const GOOGLE_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || 'DEMO_MAP_ID';

/** Map labels, search results and routes are tuned for Bangladesh. */
export const MAP_REGION = 'BD';

/** Where the map opens before a pickup is chosen: Mohakhali, the middle of the city. */
export const DHAKA_CENTER: LatLng = { lat: 23.7806, lng: 90.407 };

export const CITY_ZOOM = 12;
export const STREET_ZOOM = 15;
