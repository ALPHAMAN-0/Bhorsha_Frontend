import { api } from '@/lib/api/client';
import type {
  AppealForm,
  EmergencyContactForm,
  FloodReportForm,
  PaymentForm,
  ReportProblemForm,
} from './schemas';

/**
 * Endpoints that are not present in the current frontend API modules.
 * They are isolated here so the backend team can confirm or rename them in
 * one place. Calls use the normal gateway and surface real API errors; no
 * success state is shown unless the backend accepts the request.
 */
export const UNCONFIRMED_ENDPOINTS = {
  reportProblem: '/cases',
  floodReports: '/flood-reports',
  emergencyContact: '/users/me/emergency-contact',
  safetySummary: '/users/me/safety',
  safetySettings: '/users/me/safety',
  myPayments: '/payments/my',
  appealStrike: (strikeId: number) => `/strikes/${strikeId}/appeals`,
  startRidePayment: (rideId: number) => `/rides/${rideId}/payment`,
} as const;

export interface SafetySummary {
  emergencyContact?: { name: string; phone?: string; relation?: string | null } | null;
  reports?: Array<{ id: number; title: string; status: string; createdAt?: string }>;
  strikes?: Array<{ id: number; reason: string; status: string; endsAt?: string | null }>;
}

export interface RidePaymentResult {
  id?: number;
  status?: string;
  method?: string;
  amount_bdt?: number;
  redirect_url?: string | null;
}

export const getSafetySummary = () => api.get<SafetySummary>(UNCONFIRMED_ENDPOINTS.safetySummary);

export const saveEmergencyContact = (input: EmergencyContactForm) =>
  api.put(UNCONFIRMED_ENDPOINTS.emergencyContact, input);

const DEPTH_NOTE: Record<FloodReportForm['waterLevel'], string> = {
  ANKLE_DEEP: 'Ankle deep',
  KNEE_DEEP: 'Knee deep',
  ROAD_CLOSED: 'Road closed',
};

/** Backend flood report: coordinates plus a note naming the road and depth. */
export const reportFloodedRoad = (input: FloodReportForm) =>
  api.post(UNCONFIRMED_ENDPOINTS.floodReports, {
    lat: input.lat,
    lng: input.lng,
    note: [input.road, DEPTH_NOTE[input.waterLevel], input.note].filter(Boolean).join(' — '),
  });

export const reportProblem = (input: ReportProblemForm) =>
  api.post(UNCONFIRMED_ENDPOINTS.reportProblem, {
    category: input.category,
    ...(input.rideId ? { ride_id: input.rideId } : {}),
    ...(input.note ? { note: input.note } : {}),
  });

export const appealStrike = (input: AppealForm) =>
  api.post(UNCONFIRMED_ENDPOINTS.appealStrike(input.strikeId), { reason: input.reason });

/** Planned ledger route named in src/features/ledger/api.ts. */
export const startRidePayment = (rideId: number, input: PaymentForm) =>
  api.post<RidePaymentResult>(UNCONFIRMED_ENDPOINTS.startRidePayment(rideId), input);

export interface SafetySettings {
  shareEveryTrip: boolean;
  askForPin: boolean;
  womenOnlyFirst: boolean;
}

export const saveSafetySettings = (input: SafetySettings) =>
  api.put(UNCONFIRMED_ENDPOINTS.safetySettings, input);

export interface RiderPayment {
  id?: number | string;
  ride_id?: number | null;
  rideId?: number | null;
  amount_bdt?: number;
  amount?: number;
  method?: string | null;
  status?: string | null;
  created_at?: string | null;
  createdAt?: string | null;
}

export const getMyPayments = (page = 1, limit = 10) =>
  api.page<RiderPayment>(UNCONFIRMED_ENDPOINTS.myPayments, { page, limit });
