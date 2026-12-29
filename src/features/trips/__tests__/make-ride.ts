import type { JoinRequestView, PassengerView, QuoteResult, RideView } from '../types';

/** Test data in the shape of the API. Rider 3 sits in seat 12 of ride 48, and driver 5 drives. */

export function makeSeat(overrides: Partial<PassengerView> = {}): PassengerView {
  return {
    id: 12,
    rider_id: 3,
    status: 'CONFIRMED',
    seats: 1,
    rider_first_name: 'Nusrat',
    rider_rating: 4.9,
    origin: 'Dhanmondi 27',
    destination: 'Gulshan 1 Circle',
    pickup: { lat: 23.7551, lng: 90.3745 },
    drop: { lat: 23.7806, lng: 90.4163 },
    distance_km: 5.5,
    fare_bdt: 127.5,
    ceiling_bdt: 234.6,
    arrived_at: null,
    dropped_at: null,
    pickup_pin: '4821',
    ...overrides,
  };
}

export function makeRide({ seat, ...overrides }: Partial<RideView> & { seat?: Partial<PassengerView> } = {}): RideView {
  return {
    id: 48,
    status: 'ACCEPTED',
    vehicle_type: 'CAR',
    is_shared: false,
    women_only: false,
    dispatch_status: 'ASSIGNED',
    seats_total: 3,
    seats_free: 2,
    driver_id: 5,
    vehicle_id: 9,
    driver_first_name: 'Karim',
    driver_rating: 4.8,
    vehicle_reg_no: 'DHAKA-METRO-GA-11-2233',
    cancel_reason: null,
    created_at: '2026-12-02T09:40:00.000Z',
    accepted_at: '2026-12-02T09:41:00.000Z',
    started_at: null,
    completed_at: null,
    cancelled_at: null,
    passengers: [makeSeat(seat)],
    ...overrides,
  };
}

/** The same ride, waiting for a driver. */
export const makeRequest = (overrides: Partial<RideView> = {}): RideView =>
  makeRide({
    status: 'REQUESTED',
    dispatch_status: 'SEARCHING',
    driver_id: null,
    vehicle_id: null,
    driver_first_name: null,
    driver_rating: null,
    vehicle_reg_no: null,
    accepted_at: null,
    ...overrides,
  });

/** The same ride, after the drop-off. */
export const makeFinished = ({ seat, ...overrides }: Parameters<typeof makeRide>[0] & object = {}): RideView =>
  makeRide({
    status: 'COMPLETED',
    started_at: '2026-12-02T09:52:00.000Z',
    completed_at: '2026-12-02T10:18:00.000Z',
    seat: { status: 'DROPPED', arrived_at: '2026-12-02T09:50:00.000Z', dropped_at: '2026-12-02T10:18:00.000Z', pickup_pin: undefined, ...seat },
    ...overrides,
  });

/** What GET /rides/quote answers: Tk 170 alone, Tk 127.50 on a shared ride. */
export function makeQuote(overrides: Partial<QuoteResult> = {}): QuoteResult {
  const isShared = overrides.is_shared ?? false;
  return {
    vehicle_type: 'CAR',
    distance_km: 5.5,
    is_shared: isShared,
    base_fare_bdt: 60,
    base_distance_km: 2,
    per_km_bdt: 25,
    per_min_bdt: 2,
    predicted_minutes: 24,
    time_fare_bdt: 48,
    subtotal_bdt: 170,
    shared_fare_bdt: 127.5,
    share_discount_percent: 25,
    surge_multiplier: 1,
    surge_label: null,
    total_fare_bdt: 170,
    fare_share_bdt: isShared ? 127.5 : 170,
    brta_ceiling_bdt: 234.6,
    currency: 'BDT',
    vehicle_types_offered: ['BIKE', 'CAR', 'CNG'],
    blocked: {},
    ...overrides,
  };
}

/** Driver 6 offers rider 3 a seat on ride 60, for another 40 seconds. */
export function makeInvite(overrides: Partial<JoinRequestView> = {}): JoinRequestView {
  return {
    id: 11,
    ride_id: 60,
    route_offer_id: null,
    rider_id: 3,
    driver_id: 6,
    driver_first_name: 'Jamal',
    driver_rating: 4.7,
    initiated_by: 'DRIVER',
    status: 'PENDING',
    seats: 1,
    pickup: { lat: 23.7551, lng: 90.3745 },
    drop: { lat: 23.7806, lng: 90.4163 },
    distance_km: 5.5,
    quoted_fare_bdt: 120,
    ceiling_bdt: 234.6,
    expires_at: new Date(Date.now() + 40_000).toISOString(),
    decided_at: null,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}
