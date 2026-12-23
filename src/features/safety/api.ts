/** Mirrors the backend's safety module (bhorsha/src/modules/safety): SOS alerts. */
import { api } from '@/lib/api/client';
import type { LatLng } from '@/lib/geo';

export interface SosAlert {
  status: 'SENT';
  id: number;
  user_id: number;
  ride_id: number | null;
  lat: number | null;
  lng: number | null;
  sent_at: string;
  /** The text message to the sender's emergency contact; `to` is a masked number. */
  sms: { status: 'SENT' | 'FAILED' | 'NO_CONTACT'; to: string | null };
  /** The live-tracking page in that message. Works for 2 hours, for anyone who has the link. */
  tracking_url: string;
  tracking_expires_at: string;
}

/** POST /sos: with or without a ride. */
export const sendSos = (input: Partial<LatLng> & { ride_id?: number }) => api.post<SosAlert>('/sos', input);

/** POST /rides/{id}/sos: for a ride you are on. */
export const sendRideSos = (rideId: number, input: Partial<LatLng>) => api.post<SosAlert>(`/rides/${rideId}/sos`, input);
