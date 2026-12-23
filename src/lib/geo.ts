/**
 * Known places in Dhaka and the position of the device. The pickers offer these places first, and
 * they are all there is when the map and its search do not answer.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Place extends LatLng {
  label: string;
}

export const DHAKA_PLACES: readonly Place[] = [
  { label: 'Agargaon', lat: 23.7778, lng: 90.3802 },
  { label: 'Airport (HSIA)', lat: 23.8433, lng: 90.3978 },
  { label: 'Badda', lat: 23.7806, lng: 90.4267 },
  { label: 'Banani', lat: 23.794, lng: 90.4043 },
  { label: 'Bashundhara R/A', lat: 23.8193, lng: 90.4526 },
  { label: 'Dhanmondi 27', lat: 23.7465, lng: 90.376 },
  { label: 'Farmgate', lat: 23.7577, lng: 90.3897 },
  { label: 'Gulshan 1', lat: 23.7782, lng: 90.4182 },
  { label: 'Gulshan 2', lat: 23.7925, lng: 90.4078 },
  { label: 'Jatrabari', lat: 23.7104, lng: 90.434 },
  { label: 'Kamalapur Station', lat: 23.732, lng: 90.426 },
  { label: 'Karwan Bazar', lat: 23.7509, lng: 90.3935 },
  { label: 'Kuril', lat: 23.8135, lng: 90.4245 },
  { label: 'Malibagh', lat: 23.7491, lng: 90.413 },
  { label: 'Mirpur 10', lat: 23.8069, lng: 90.3687 },
  { label: 'Mohakhali', lat: 23.7806, lng: 90.407 },
  { label: 'Mohammadpur', lat: 23.7662, lng: 90.3589 },
  { label: 'Motijheel', lat: 23.733, lng: 90.4172 },
  { label: 'New Market', lat: 23.734, lng: 90.3846 },
  { label: 'Notun Bazar', lat: 23.7979, lng: 90.4234 },
  { label: 'Rampura', lat: 23.7614, lng: 90.4198 },
  { label: 'Sadarghat', lat: 23.7085, lng: 90.411 },
  { label: 'Shahbagh', lat: 23.7387, lng: 90.3958 },
  { label: 'Uttara Sector 7', lat: 23.8728, lng: 90.3984 },
];

/**
 * Straight-line distance in km, two decimals. The backend measures the same way
 * when no route distance is sent; sending it explicitly keeps the quote and the
 * booked fare identical.
 */
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)) * 100) / 100;
}

export type GeolocationFailureReason =
  | 'insecure'
  | 'unsupported'
  | 'denied'
  | 'os-denied'
  | 'unavailable'
  | 'timeout';

export type GeolocationResult =
  | { ok: true; coords: LatLng }
  | { ok: false; reason: GeolocationFailureReason; detail?: string };

async function readPermissionState(): Promise<PermissionState | 'unknown'> {
  try {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return 'unknown';
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state;
  } catch {
    return 'unknown';
  }
}

function readBrowserPosition(options: PositionOptions): Promise<GeolocationResult> {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          ok: true,
          coords: { lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) },
        }),
      (err) => {
        const reason: GeolocationFailureReason =
          err.code === 1 ? 'denied' : err.code === 3 ? 'timeout' : 'unavailable';
        resolve({ ok: false, reason, detail: err.message || undefined });
      },
      options,
    );
  });
}

/**
 * Queries device geolocation, trying high accuracy first and falling back to
 * low-accuracy network/Wi-Fi positioning (common on desktop Windows Chrome).
 */
export async function currentPositionDetailed(): Promise<GeolocationResult> {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return { ok: false, reason: 'insecure' };
  }
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return { ok: false, reason: 'unsupported' };
  }

  const accurate = await readBrowserPosition({
    enableHighAccuracy: true,
    timeout: 4500,
    maximumAge: 30_000,
  });
  if (accurate.ok) return accurate;

  const permState = accurate.reason === 'denied' ? await readPermissionState() : 'unknown';
  if (accurate.reason === 'denied' && permState === 'denied') {
    return accurate;
  }

  // Desktop browsers or OS coarse-only privacy modes may reject high accuracy yet still return coarse location.
  const coarse = await readBrowserPosition({
    enableHighAccuracy: false,
    timeout: 7000,
    maximumAge: 300_000,
  });
  if (coarse.ok) return coarse;

  if (coarse.reason === 'denied') {
    const finalPerm = permState === 'unknown' ? await readPermissionState() : permState;
    if (finalPerm === 'granted') {
      return { ok: false, reason: 'os-denied', detail: coarse.detail ?? accurate.detail };
    }
  }
  return coarse;
}

/**
 * The device's position, or null when the user refuses or the browser has none. While the browser's
 * permission question is open there is no answer at all, and no timeout runs: a caller that cannot
 * wait for that uses withinMs().
 */
export async function currentPosition(): Promise<LatLng | null> {
  const res = await currentPositionDetailed();
  return res.ok ? res.coords : null;
}

/** What the promise gives within ms milliseconds, or null when it is not there by then. */
export function withinMs<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);
}

function round(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
