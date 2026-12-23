import { DHAKA_PLACES, distanceKm, type Place } from '@/lib/geo';
import type { LatLngPoint } from './types';

const DEFAULT_BIAS: LatLngPoint = { lat: 23.7806, lng: 90.407 };

function round6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

interface NominatimReverseItem {
  display_name?: string;
  name?: string;
  address?: {
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    quarter?: string;
    city?: string;
    town?: string;
    village?: string;
    country?: string;
  };
}

/** Filters local quick-pick places matching the query (used for empty/fallback states). */
export function filterLocalPlaces(query: string, limit = 5): Place[] {
  const q = query.trim().toLowerCase();
  if (!q) return DHAKA_PLACES.slice(0, limit);
  return DHAKA_PLACES.filter((p) => p.label.toLowerCase().includes(q)).slice(0, limit);
}

function formatPhotonLabel(props?: PhotonFeature['properties']): string {
  if (!props) return 'Selected location';
  const street = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const rawParts = [props.name, street, props.district, props.city || props.state, props.country]
    .filter((s): s is string => Boolean(s && s.trim()));
  const unique = rawParts.filter((val, idx, arr) => arr.indexOf(val) === idx);
  return (unique.slice(0, 4).join(', ') || 'Selected location').slice(0, 160);
}

function mergeUniquePlaces(groups: Place[][], limit = 8): Place[] {
  const merged: Place[] = [];
  for (const list of groups) {
    for (const candidate of list) {
      const duplicate = merged.some(
        (existing) =>
          existing.label.toLowerCase() === candidate.label.toLowerCase() ||
          distanceKm(existing, candidate) < 0.03,
      );
      if (!duplicate) merged.push(candidate);
      if (merged.length >= limit) return merged;
    }
  }
  return merged;
}

/**
 * Search as you type: the known places first, then Photon, which looks near the active area first
 * but finds places anywhere. It never asks Nominatim: its usage policy does not allow this kind of
 * search, only looking up the address of one point (reverseGeocode).
 */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
  bias: LatLngPoint = DEFAULT_BIAS,
): Promise<Place[]> {
  const trimmed = query.trim();
  const local = filterLocalPlaces(trimmed, 3);
  if (trimmed.length < 2) return DHAKA_PLACES.slice(0, 6);

  const photonResults: Place[] = [];
  try {
    const params = new URLSearchParams({
      q: trimmed,
      limit: '8',
      lang: 'en',
      lat: String(bias.lat),
      lon: String(bias.lng),
      location_bias_scale: '0.35',
    });
    const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const json = (await res.json()) as { features?: PhotonFeature[] };
      for (const feature of json.features ?? []) {
        const coords = feature.geometry?.coordinates;
        if (!coords || coords.length < 2) continue;
        const lng = Number(coords[0]);
        const lat = Number(coords[1]);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        photonResults.push({
          label: formatPhotonLabel(feature.properties),
          lat: round6(lat),
          lng: round6(lng),
        });
      }
    }
  } catch {
    // Photon failed or the search was given up: the known places are still there.
  }

  return mergeUniquePlaces([local, photonResults], 8);
}

/** Converts any global map coordinates into a concise street/city/country label. */
export async function reverseGeocode(point: LatLngPoint, signal?: AbortSignal): Promise<string> {
  const fallback = `Pin (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`;
  try {
    const params = new URLSearchParams({
      lat: String(point.lat),
      lon: String(point.lng),
      format: 'jsonv2',
      'accept-language': 'en',
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return fallback;
    const json = (await res.json()) as NominatimReverseItem;
    const addr = json.address;
    const locality = addr?.neighbourhood || addr?.quarter || addr?.suburb;
    const city = addr?.city || addr?.town || addr?.village;
    const parts = [json.name || addr?.road, locality, city, addr?.country]
      .filter((s): s is string => Boolean(s && s.trim()))
      .filter((val, idx, arr) => arr.indexOf(val) === idx);

    if (parts.length > 0) return parts.slice(0, 4).join(', ').slice(0, 160);
    if (json.display_name) {
      return json.display_name
        .split(',')
        .slice(0, 3)
        .map((s) => s.trim())
        .join(', ')
        .slice(0, 160);
    }
    return fallback;
  } catch {
    return fallback;
  }
}
