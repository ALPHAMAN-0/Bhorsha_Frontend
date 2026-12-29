import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getMock, pageMock, postMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  pageMock: vi.fn(),
  postMock: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
  api: {
    get: getMock,
    page: pageMock,
    post: postMock,
  },
}));

import { currentPositionDetailed } from '@/lib/geo';
import {
  acceptJoinRequest,
  cancelRide,
  createJoinRequest,
  createRide,
  declineJoinRequest,
  getQuote,
  getRide,
  listAllRides,
  listMyJoinRequests,
  listMyRides,
  listNearbyOffers,
  rateRide,
} from '../api';
import {
  compactNominatimLabel,
  filterLocalPlaces,
  reverseGeocode,
  searchPlaces,
} from '../geocoding';
import {
  isRideLiveForRider,
  isTripOverForRider,
  mySeat,
  remainingSeconds,
  type RideView,
} from '../types';

function makeRide(overrides: Partial<RideView> = {}): RideView {
  return {
    id: 48,
    status: 'ACCEPTED',
    vehicle_type: 'CAR',
    is_shared: true,
    seats_total: 3,
    seats_free: 1,
    driver_id: 5,
    vehicle_id: 9,
    cancel_reason: null,
    created_at: '2026-12-02T09:40:00.000Z',
    accepted_at: '2026-12-02T09:41:00.000Z',
    started_at: null,
    completed_at: null,
    cancelled_at: null,
    passengers: [
      {
        id: 11,
        rider_id: 99,
        status: 'CONFIRMED',
        seats: 1,
      },
      {
        id: 12,
        rider_id: 3,
        status: 'CONFIRMED',
        seats: 1,
        origin: 'Dhanmondi 27',
        destination: 'Gulshan 1',
        distance_km: 6.4,
        fare_bdt: 127.5,
        ceiling_bdt: 234.6,
        pickup_pin: '4821',
      },
    ],
    ...overrides,
  };
}

describe('trips pure domain helpers', () => {
  it('locates the viewer own seat safely (never returns a co-rider PINless seat when viewerId matches)', () => {
    const ride = makeRide();
    const seat = mySeat(ride, 3);
    expect(seat?.id).toBe(12);
    expect(seat?.pickup_pin).toBe('4821');
  });

  it('tracks live vs trip-over states accurately including shared partial drop-off', () => {
    const active = makeRide({ status: 'IN_PROGRESS' });
    expect(isRideLiveForRider(active, 3)).toBe(true);
    expect(isTripOverForRider(active, 3)).toBe(false);

    // On a shared ride, once this passenger is DROPPED their trip is over even while ride stays IN_PROGRESS
    const droppedShared = makeRide({
      status: 'IN_PROGRESS',
      passengers: [
        { id: 11, rider_id: 99, status: 'PICKED_UP', seats: 1 },
        { id: 12, rider_id: 3, status: 'DROPPED', seats: 1, fare_bdt: 127.5 },
      ],
    });
    expect(isRideLiveForRider(droppedShared, 3)).toBe(false);
    expect(isTripOverForRider(droppedShared, 3)).toBe(true);

    const cancelled = makeRide({ status: 'CANCELLED' });
    expect(isRideLiveForRider(cancelled, 3)).toBe(false);
    expect(isTripOverForRider(cancelled, 3)).toBe(false);
  });

  it('computes non-negative remainingSeconds accurately', () => {
    const now = Date.parse('2026-12-03T10:00:00.000Z');
    expect(remainingSeconds('2026-12-03T10:00:42.000Z', now)).toBe(42);
    expect(remainingSeconds('2026-12-03T09:59:50.000Z', now)).toBe(0);
    expect(remainingSeconds('invalid-date', now)).toBe(0);
  });
});

describe('trips API DTO contracts (matches Bhorsha_Backend ValidationPipe)', () => {
  beforeEach(() => {
    getMock.mockReset();
    pageMock.mockReset();
    postMock.mockReset();
  });

  it('enforces BIKE solo rule in createRide and trims origin/destination within 200 chars', async () => {
    postMock.mockResolvedValue({});
    await createRide({
      origin: '  Dhanmondi 27  ',
      destination: '  Gulshan 1  ',
      vehicle_type: 'BIKE',
      is_shared: true,
      origin_lat: 23.7465,
      origin_lng: 90.376,
      dest_lat: 23.7782,
      dest_lng: 90.4182,
      distance_km: 6.4,
    });

    expect(postMock).toHaveBeenCalledWith('/rides', {
      vehicle_type: 'BIKE',
      is_shared: false,
      origin_lat: 23.7465,
      origin_lng: 90.376,
      dest_lat: 23.7782,
      dest_lng: 90.4182,
      origin: 'Dhanmondi 27',
      destination: 'Gulshan 1',
      distance_km: 6.4,
    });
  });

  it('sends women_only with a shared women-only booking', async () => {
    postMock.mockResolvedValue({});
    await createRide({
      vehicle_type: 'CAR',
      is_shared: true,
      women_only: true,
      origin_lat: 23.7465,
      origin_lng: 90.376,
      dest_lat: 23.7782,
      dest_lng: 90.4182,
    });
    expect(postMock).toHaveBeenCalledWith('/rides', expect.objectContaining({
      is_shared: true,
      women_only: true,
    }));
  });

  it('sends strictly one of ride_id OR route_offer_id in createJoinRequest with dropoff_lat/lng', async () => {
    postMock.mockResolvedValue({});
    await createJoinRequest({
      ride_id: 14,
      route_offer_id: 99,
      seats: 1,
      pickup_lat: 23.7577,
      pickup_lng: 90.3897,
      dropoff_lat: 23.7782,
      dropoff_lng: 90.4182,
      distance_km: 3.8,
    });

    const sentBody = postMock.mock.calls[0][1] as Record<string, unknown>;
    expect(sentBody).toHaveProperty('ride_id', 14);
    expect(sentBody).not.toHaveProperty('route_offer_id');
    expect(sentBody).toHaveProperty('dropoff_lat', 23.7782);
    expect(sentBody).toHaveProperty('dropoff_lng', 90.4182);
  });

  it('sends ratee_id and score (not stars) in rateRide and strips empty comments', async () => {
    postMock.mockResolvedValue({});
    await rateRide({ ride_id: 48, ratee_id: 5, score: 5, comment: '   ' });
    expect(postMock).toHaveBeenCalledWith('/ratings', {
      ride_id: 48,
      ratee_id: 5,
      score: 5,
    });
  });

  it('routes all other endpoints to exact backend paths', async () => {
    getMock.mockResolvedValue({});
    pageMock.mockResolvedValue({ items: [], meta: { page: 1, limit: 10, total: 0 } });
    postMock.mockResolvedValue({});

    await getQuote({ vehicle_type: 'CAR', distance_km: 6.4, is_shared: true });
    expect(getMock).toHaveBeenCalledWith('/rides/quote', {
      vehicle_type: 'CAR',
      distance_km: 6.4,
      is_shared: true,
    });

    await listMyRides({ page: 1, limit: 10 });
    expect(pageMock).toHaveBeenCalledWith('/rides/my', { page: 1, limit: 10 });

    await listAllRides({ page: 2, limit: 20, status: 'IN_PROGRESS' });
    expect(pageMock).toHaveBeenCalledWith('/rides', { page: 2, limit: 20, status: 'IN_PROGRESS' });

    await getRide(48);
    expect(getMock).toHaveBeenCalledWith('/rides/48');

    await cancelRide(48);
    expect(postMock).toHaveBeenCalledWith('/rides/48/cancel');

    await listNearbyOffers({ lat: 23.81, lng: 90.41, radius_km: 5 });
    expect(getMock).toHaveBeenCalledWith('/route-offers/nearby', {
      lat: 23.81,
      lng: 90.41,
      radius_km: 5,
    });

    await listMyJoinRequests();
    expect(getMock).toHaveBeenCalledWith('/join-requests/my');

    await acceptJoinRequest(7);
    expect(postMock).toHaveBeenCalledWith('/join-requests/7/accept');

    await declineJoinRequest(7);
    expect(postMock).toHaveBeenCalledWith('/join-requests/7/decline');
  });
});

describe('geocoding & autocomplete helpers', () => {
  it('filters local Dhaka places immediately and compacts Nominatim display names', () => {
    const matches = filterLocalPlaces('mirpur');
    expect(matches.some((p) => p.label === 'Mirpur 10')).toBe(true);

    expect(
      compactNominatimLabel({
        display_name: 'Road 7A, Dhanmondi R/A, Dhaka, Dhaka Division, 1209, Bangladesh',
      }),
    ).toBe('Road 7A, Dhanmondi R/A, Bangladesh');
  });

  it('searches worldwide (Photon + Nominatim without country lock) and falls back offline', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('photon.komoot.io')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              features: [
                {
                  geometry: { coordinates: [139.7454, 35.6586] },
                  properties: { name: 'Tokyo Tower', city: 'Tokyo', country: 'Japan' },
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify([
            {
              display_name: 'Shibuya Crossing, Shibuya, Tokyo, Japan',
              lat: '35.6595',
              lon: '139.7004',
            },
          ]),
          { status: 200 },
        ),
      );
    });

    const results = await searchPlaces('Tokyo');
    // Verifies no countrycodes=bd restriction is passed to global Nominatim
    const nominatimCall = fetchSpy.mock.calls.find(([u]) => String(u).includes('nominatim'));
    expect(String(nominatimCall?.[0])).not.toContain('countrycodes=');
    expect(results.some((r) => r.label.includes('Tokyo Tower'))).toBe(true);
    expect(results.some((r) => r.label.includes('Shibuya Crossing'))).toBe(true);

    fetchSpy.mockRejectedValue(new Error('network down'));
    const fallbackResults = await searchPlaces('Uttara');
    expect(fallbackResults.some((r) => r.label === 'Uttara Sector 7')).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          address: { road: 'Satmasjid Road', suburb: 'Dhanmondi', city: 'Dhaka', country: 'Bangladesh' },
        }),
        { status: 200 },
      ),
    );
    expect(await reverseGeocode({ lat: 23.7465, lng: 90.376 })).toBe(
      'Satmasjid Road, Dhanmondi, Dhaka, Bangladesh',
    );

    fetchSpy.mockRejectedValueOnce(new Error('offline'));
    expect(await reverseGeocode({ lat: 23.7465, lng: 90.376 })).toBe('Pin (23.7465, 90.3760)');

    fetchSpy.mockRestore();
  });

  it('falls back to coarse Wi-Fi/network geolocation when high-accuracy fails on desktop', async () => {
    const getCurrentPosition = vi.fn(
      (
        onSuccess: PositionCallback,
        onError: PositionErrorCallback,
        options?: PositionOptions,
      ) => {
        if (options?.enableHighAccuracy) {
          onError({ code: 2, message: 'Position unavailable', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
        } else {
          onSuccess({ coords: { latitude: 23.8103, longitude: 90.4125 } } as GeolocationPosition);
        }
      },
    );

    const originalGeo = navigator.geolocation;
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    try {
      const res = await currentPositionDetailed();
      expect(getCurrentPosition).toHaveBeenCalledTimes(2);
      expect(res).toEqual({ ok: true, coords: { lat: 23.8103, lng: 90.4125 } });

      // When site permission is granted yet Windows/webview blocks geolocation, retries coarse then surfaces os-denied
      const origPerms = navigator.permissions;
      Object.defineProperty(navigator, 'permissions', {
        configurable: true,
        value: { query: vi.fn().mockResolvedValue({ state: 'granted' }) },
      });
      getCurrentPosition.mockImplementation(
        (_onSuccess: PositionCallback, onError: PositionErrorCallback) => {
          onError({ code: 1, message: 'User denied Geolocation', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
        },
      );
      try {
        const osDenied = await currentPositionDetailed();
        expect(osDenied).toEqual({
          ok: false,
          reason: 'os-denied',
          detail: 'User denied Geolocation',
        });
      } finally {
        Object.defineProperty(navigator, 'permissions', {
          configurable: true,
          value: origPerms,
        });
      }
    } finally {
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: originalGeo,
      });
    }
  });
});
