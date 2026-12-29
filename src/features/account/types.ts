import type { Tone } from '@/components/ui/badge';
import type { Appeal, CaseStatus, CaseType, Strike, SupportCase } from '@/features/cases/types';

/** GET /cases/my: a case I reported. */
export type MyCase = SupportCase & { evidence_count: number };

/** GET /strikes/my: a strike against me, with my appeal. The API also sends the officer's id; the page does not use it. */
export type MyStrike = Omit<Strike, 'issued_by'> & {
  appeal: (Pick<Appeal, 'id' | 'status' | 'statement' | 'decision_reason' | 'decided_at'> & { created_at: string }) | null;
};

/** POST /cases */
export interface ReportInput {
  type: CaseType;
  description: string;
  rideId?: number;
  /** The person it is about. */
  subjectId?: number;
  /** OVERCHARGE only. */
  amountClaimedTk?: number;
}

/** The API's limit for a report and an appeal. */
export const TEXT_MAX = 4000;
/** More than this is a slip of the finger: no ride costs so much. */
export const CLAIM_MAX_TK = 100_000;

export const CASE_TYPE_TEXT: Record<CaseType, string> = {
  OVERCHARGE: 'I was charged too much',
  SAFETY: 'I did not feel safe',
  CONDUCT: 'Someone behaved badly',
  OTHER: 'Something else',
};

/** A case's status in the words of the person who reported it. For them, "upheld" is good news. */
export const REPORT_STATUS: Record<CaseStatus, { label: string; tone: Tone; text: string }> = {
  OPEN: { label: 'Received', tone: 'amber', text: 'We have your report. Someone will pick it up.' },
  UNDER_REVIEW: { label: 'Being checked', tone: 'blue', text: 'Someone at Bhorsha Ride is looking into it.' },
  UPHELD: { label: 'We agreed', tone: 'green', text: 'We agreed with your report.' },
  DISMISSED: { label: 'Closed', tone: 'gray', text: 'We closed this report without taking action.' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'gray', text: 'You withdrew this report.' },
};
