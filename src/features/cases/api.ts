import { api } from '@/lib/api/client';
import type { Appeal, AppealStatus, AppealWithStrike, CaseLogEntry, CaseLogMeta, Strike, StrikeStatus, SupportCase, UpdateCaseInput } from './types';

export const listCases = (query: { status?: string; limit: number }) => api.get<SupportCase[]>('/cases', query);

export const getCase = (id: number) => api.get<SupportCase>(`/cases/${id}`);

export async function getCaseLogs(id: number, options: { all: boolean; limit: number }) {
  const page = await api.page<CaseLogEntry>(`/cases/${id}/logs`, { all: options.all ? 'true' : undefined, limit: options.limit });
  return { items: page.items, meta: page.meta as unknown as CaseLogMeta };
}

export const updateCase = (id: number, input: UpdateCaseInput) => api.patch<SupportCase>(`/cases/${id}`, input);

/** The API has no filter by case, so the strikes of the case's subject are loaded and narrowed by case_id. */
export const listStrikesOfUser = (userId: number) => api.get<Strike[]>('/strikes', { userId, limit: 100 });

export const createStrike = (input: { caseId: number; userId: number; reason: string }) => api.post<Strike>('/strikes', input);

/** The newest strikes or appeals. The API gives at most 100 and has no next page. */
export const MAX_ROWS = 100;
export const listStrikes = (query: { userId?: number; status?: StrikeStatus }) => api.get<Strike[]>('/strikes', { ...query, limit: MAX_ROWS });
export const listAppeals = (status?: AppealStatus) => api.get<AppealWithStrike[]>('/appeals', { status, limit: MAX_ROWS });

/** Only while the strike is ACTIVE and has not expired. */
export const updateStrike = (id: number, input: { reason?: string; expiresAt?: string }) => api.patch<Strike>(`/strikes/${id}`, input);
/** The strike stops counting; a suspension it caused ends when fewer than 3 are left. */
export const revokeStrike = (id: number) => api.delete<Strike>(`/strikes/${id}`);

/** The officer who issued the strike and the struck user get a 403. */
export const decideAppeal = (id: number, input: { status: 'ACCEPTED' | 'REJECTED'; decisionReason: string }) =>
  api.patch<Appeal>(`/appeals/${id}`, input);
