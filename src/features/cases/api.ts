import { api } from '@/lib/api/client';
import type { Appeal, CaseLogEntry, CaseLogMeta, Strike, SupportCase, UpdateCaseInput } from './types';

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

/** There is no endpoint that lists appeals: an officer decides one by its id. */
export const decideAppeal = (id: number, input: { status: 'ACCEPTED' | 'REJECTED'; decisionReason: string }) =>
  api.patch<Appeal>(`/appeals/${id}`, input);
