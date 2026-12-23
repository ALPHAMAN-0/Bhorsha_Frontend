export const CASE_STATUSES = ['OPEN', 'UNDER_REVIEW', 'UPHELD', 'DISMISSED', 'WITHDRAWN'] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

export const CASE_TYPES = ['OVERCHARGE', 'SAFETY', 'CONDUCT', 'OTHER'] as const;
export type CaseType = (typeof CASE_TYPES)[number];

/** Closed cases can no longer change (the API answers 409). */
export const CLOSED_CASE_STATUSES: readonly CaseStatus[] = ['UPHELD', 'DISMISSED', 'WITHDRAWN'];

/** A support case as the API sends it: the database row, in snake_case (trust/cases.service.ts, caseView). */
export interface SupportCase {
  id: number;
  type: CaseType;
  status: CaseStatus;
  reporter_id: number;
  subject_id: number | null;
  ride_id: number | null;
  assigned_to: number | null;
  description: string;
  amount_claimed_tk: number | string | null;
  resolution: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

/** One row of GET /cases/:id/logs: what a user did in the app and what the app answered. */
export interface CaseLogEntry {
  id: number | string;
  request_id: string | null;
  created_at: string;
  party: 'REPORTER' | 'SUBJECT' | 'OTHER' | null;
  user_id: number | null;
  user_name: string | null;
  user_role: string | null;
  action: string;
  method: string;
  route: string | null;
  path: string;
  ride_id: number | null;
  status: number;
  error_code: string | null;
  error_message: string | null;
  duration_ms: number;
}

export interface CaseLogMeta {
  case_id: number;
  ride_id: number | null;
  reporter_since: string;
  reported_at: string;
  all: boolean;
  limit: number;
  /** True when older rows exist that are not shown. */
  more: boolean;
}

export const STRIKE_STATUSES = ['ACTIVE', 'OVERTURNED', 'REVOKED'] as const;
export type StrikeStatus = (typeof STRIKE_STATUSES)[number];

/** A strike row (trust/strikes.service.ts), snake_case. */
export interface Strike {
  id: number;
  user_id: number;
  case_id: number;
  issued_by: number;
  reason: string;
  status: StrikeStatus;
  issued_at: string;
  expires_at: string;
  revoked_at: string | null;
}

export const APPEAL_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED'] as const;
export type AppealStatus = (typeof APPEAL_STATUSES)[number];

export interface Appeal {
  id: number;
  strike_id: number;
  statement: string;
  status: AppealStatus;
  decided_by: number | null;
  decision_reason: string | null;
  decided_at: string | null;
  created_at: string;
}

/** GET /appeals: each with the strike it is about. */
export interface AppealWithStrike extends Appeal {
  strike: Omit<Strike, 'revoked_at'>;
}

export interface UpdateCaseInput {
  assignedTo?: number;
  status?: CaseStatus;
  resolution?: string;
}
