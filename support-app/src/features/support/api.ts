import { api } from '@/lib/api/client';
import type { AppealWithStrike, Strike, SupportCase } from '@/features/cases/types';
import type { SupportDashboardData } from './dashboard';

/** Loads dashboard metrics from the same permission-checked lists used by the ops screens. */
export async function getSupportDashboard(): Promise<SupportDashboardData> {
  const [cases, strikes, appeals] = await Promise.all([
    api.get<SupportCase[]>('/cases', { limit: 100 }),
    api.get<Strike[]>('/strikes', { limit: 100 }),
    api.get<AppealWithStrike[]>('/appeals', { status: 'PENDING', limit: 100 }),
  ]);
  return { cases, strikes, appeals };
}
