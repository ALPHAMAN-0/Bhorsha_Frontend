import type { AppealWithStrike, Strike } from './types';

const issuedAt = '2026-02-01T00:00:00.000Z';

export const strikesPreview: Strike[] = [
  { id: 8, user_id: 6, case_id: 11, issued_by: 20, reason: 'Asked for Tk 50 extra', status: 'ACTIVE', issued_at: issuedAt, expires_at: '2027-03-24T17:59:59.000Z', revoked_at: null },
  { id: 7, user_id: 8, case_id: 5, issued_by: 20, reason: 'Asked for Tk 30 extra', status: 'ACTIVE', issued_at: issuedAt, expires_at: '2027-03-18T17:59:59.000Z', revoked_at: null },
  { id: 6, user_id: 4, case_id: 4, issued_by: 21, reason: 'Drove too fast', status: 'ACTIVE', issued_at: issuedAt, expires_at: '2027-03-02T17:59:59.000Z', revoked_at: null },
  { id: 5, user_id: 7, case_id: 3, issued_by: 21, reason: 'Cancelled late 4 times', status: 'ACTIVE', issued_at: issuedAt, expires_at: '2027-02-27T17:59:59.000Z', revoked_at: null },
  { id: 2, user_id: 11, case_id: 2, issued_by: 21, reason: 'Rude to a rider', status: 'REVOKED', issued_at: issuedAt, expires_at: '2026-02-27T17:59:59.000Z', revoked_at: '2026-02-02T00:00:00.000Z' },
];

export const appealsPreview: AppealWithStrike[] = [
  {
    id: 31, strike_id: 5, statement: 'I cancelled late because the pickup location in the app was wrong.', status: 'PENDING',
    decided_by: null, decision_reason: null, decided_at: null, created_at: '2026-12-28T02:11:00.000Z',
    strike: { id: 5, user_id: 7, case_id: 3, issued_by: 21, reason: 'Cancelled late 4 times', status: 'ACTIVE', issued_at: issuedAt, expires_at: '2027-02-27T17:59:59.000Z' },
  },
  {
    id: 32, strike_id: 7, statement: 'The extra amount was for waiting time at pickup.', status: 'PENDING',
    decided_by: null, decision_reason: null, decided_at: null, created_at: '2026-12-28T02:52:00.000Z',
    strike: { id: 7, user_id: 8, case_id: 5, issued_by: 20, reason: 'Asked for Tk 30 extra', status: 'ACTIVE', issued_at: issuedAt, expires_at: '2027-03-18T17:59:59.000Z' },
  },
];

export const strikePreviewPeople: Record<number, string> = {
  4: 'Jamal Hossain', 6: 'Karim Mia', 7: 'Sadia Afrin', 8: 'Abul Kalam', 11: 'Rafiq Ahmed', 20: 'Mahbuba Nasrin', 21: 'Mahmud Hasan',
};
