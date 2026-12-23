import { api } from '@/lib/api/client';
import type { SupportCase } from '@/features/cases/types';
import type { MyCase, MyStrike, ReportInput } from './types';

export const listMyCases = (page: number, limit: number) => api.page<MyCase>('/cases/my', { page, limit });
export const reportProblem = (input: ReportInput) => api.post<SupportCase>('/cases', input);
/** Only while nobody has decided it. */
export const withdrawCase = (id: number) => api.delete<unknown>(`/cases/${id}`);

export const listMyStrikes = (page: number, limit: number) => api.page<MyStrike>('/strikes/my', { page, limit });
/** One appeal per strike, and only while the strike is active. */
export const appealStrike = (strikeId: number, statement: string) => api.post<unknown>(`/strikes/${strikeId}/appeals`, { statement });
