/** One row of GET /audit-logs: a change that was saved, with the values before and after it. */
export interface AuditLog {
  id: number;
  /** Null when the system did it. */
  user_id: number | null;
  action: string;
  /** The table that changed. */
  entity: string;
  entity_id: string | null;
  old_value: unknown;
  new_value: unknown;
  ip_address: string | null;
  request_id: string | null;
  created_at: string;
}

/** The tables that the API writes audit rows for, as staff call them. */
export const AUDIT_ENTITIES = {
  support_cases: 'Case',
  case_evidence: 'Case evidence',
  strikes: 'Strike',
  appeals: 'Appeal',
  users: 'User',
  driver_profiles: 'Driver',
  driver_documents: 'Driver paper',
  vehicles: 'Vehicle',
  rides: 'Ride',
  ride_passengers: 'Seat',
  dispatch_attempts: 'Dispatch offer',
  join_requests: 'Join request',
  share_prompts: 'Sharing question',
  route_offers: 'Route offer',
  heading_home_sessions: 'Heading home',
  ratings: 'Rating',
  payment_intents: 'Payment',
  payment_refunds: 'Refund',
  payment_reconciliations: 'Nightly check',
  fare_rules: 'Fare rule',
  zone_rules: 'Zone rule',
  flood_reports: 'Flood report',
  flood_votes: 'Flood vote',
  request_logs: 'Request log',
} as const;
export type AuditEntity = keyof typeof AUDIT_ENTITIES;
