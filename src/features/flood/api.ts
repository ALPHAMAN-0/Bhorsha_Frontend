import { api } from '@/lib/api/client';
import type { LatLng } from '@/lib/geo';
import type { ActiveZone, FloodReport, FloodVote } from './types';

export const listNearbyFloods = (near: LatLng) => api.get<FloodReport[]>('/flood-reports/nearby', { lat: near.lat, lng: near.lng });
/** Reports deep water where the device is now. */
export const reportFlood = (input: LatLng & { note?: string }) => api.post<FloodReport>('/flood-reports', input);
/** Counts only from within 500 m of the water, in the report's first hour. */
export const voteOnFlood = (id: number, input: LatLng & { vote: FloodVote }) =>
  api.post<FloodReport>(`/flood-reports/${id}/votes`, input);
export const listActiveZones = () => api.get<ActiveZone[]>('/zone-rules/active');
