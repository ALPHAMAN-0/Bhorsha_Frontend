import type { CaseType, SupportCase } from '@/features/cases/types';
import { api, type Page } from '@/lib/api/client';

/** The rider's own ride view. Sensitive ride data stays behind this app's cookie gateway. */
export interface ReportRide {
  id: number;
  status: string;
  created_at: string;
  driver_id: number | null;
  driver_first_name?: string | null;
  passengers: Array<{
    rider_id: number;
    rider_first_name?: string;
    status: string;
    origin?: string | null;
    destination?: string | null;
    fare_bdt?: number;
    ceiling_bdt?: number;
  }>;
}

export type CreateReportInput = {
  type: CaseType;
  description: string;
  rideId?: number;
  subjectId?: number;
  amountClaimedTk?: number;
};

export const listMyReportRides = (page = 1, limit = 20): Promise<Page<ReportRide>> =>
  api.page<ReportRide>('/rides/my', { page, limit });

export const getMyReportRide = (id: number) => api.get<ReportRide>(`/rides/${id}`);
export const createReport = (input: CreateReportInput) => api.post<SupportCase>('/cases', input);
export const addReportEvidence = (caseId: number, form: FormData) =>
  api.post(`/cases/${caseId}/evidence`, form);
