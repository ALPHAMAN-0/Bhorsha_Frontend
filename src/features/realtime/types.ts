/** GET /ops/live (realtime/ops-live.service.ts). Times are ISO strings. */
export interface OpsDriverSnapshot {
  driverId: number;
  lat: number | null;
  lng: number | null;
  lastLocationAt: string | null;
  vehicleTypes: string[];
  rideId: number | null;
  rideStatus: string | null;
}

export interface OpsRideSnapshot {
  rideId: number;
  status: string;
  version: number;
  vehicleType: string;
  driverId: number | null;
  isShared: boolean;
  seatsFree: number;
  createdAt: string;
}

export interface OpsLiveSnapshot {
  city: string;
  at: string;
  drivers: OpsDriverSnapshot[];
  rides: OpsRideSnapshot[];
}

/** The `driver:location` event of the /ops namespace. `rideId` is the driver's first active ride, or null. */
export interface DriverLocationEvent {
  driverId: number;
  rideId: number | null;
  lat: number;
  lng: number;
  at: string;
}

/** The `ride:updated` event: a hint that carries the ride's version. */
export interface RideUpdatedEvent {
  rideId: number;
  status: string;
  version: number;
  at: string;
}

/** The ticket the BFF route returns. */
export interface SocketTicket {
  ticket: string;
  expiresInSeconds: number;
}
