import { CASE_MAX_LIMIT } from '@/features/cases/filters';
import type { AppealWithStrike, CaseStatus, SupportCase } from '@/features/cases/types';
import { driversRead } from '@/features/fleet/reads';
import type { Read } from '@/lib/api/read';

/** Every case that is not closed. Under ['cases', 'list'], so a decision on a case loads them again. */
export const casesToDoRead: Read<SupportCase[]> = {
  queryKey: ['cases', 'list', 'to do'],
  load: async (api) => {
    const all = (status: CaseStatus) => api.get<SupportCase[]>('/cases', { status, limit: CASE_MAX_LIMIT });
    return (await Promise.all([all('OPEN'), all('UNDER_REVIEW')])).flat();
  },
};

/** The key of useAppeals('PENDING'). */
export const appealsToDecideRead: Read<AppealWithStrike[]> = {
  queryKey: ['appeals', 'list', 'PENDING'],
  load: (api) => api.get('/appeals', { status: 'PENDING', limit: CASE_MAX_LIMIT }),
};

/** Only its total is used. Admin only. */
export const verifiedDriversRead = driversRead({ verification: 'VERIFIED', page: 1, limit: 1 });
