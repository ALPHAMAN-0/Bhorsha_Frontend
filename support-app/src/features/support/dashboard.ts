import type { AppealWithStrike, SupportCase } from '@/features/cases/types';

export type SupportDashboardData = {
  cases: SupportCase[];
  strikes: Array<{ id: number; status: string; issued_at: string }>;
  appeals: AppealWithStrike[];
};

export function supportDashboardStats(data: SupportDashboardData, now = Date.now()) {
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const casesByType = [
    { type: 'Overcharge', count: 0 },
    { type: 'Safety', count: 0 },
    { type: 'Conduct', count: 0 },
    { type: 'Other', count: 0 },
  ];
  for (const item of data.cases) {
    const entry = casesByType.find(({ type }) => type.toUpperCase() === item.type);
    if (entry) entry.count += 1;
  }

  const casesPerWeek = Array.from({ length: 7 }, (_, offset) => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - offset));
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    return {
      label: day.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'Asia/Dhaka' }),
      count: data.cases.filter((item) => {
        const created = Date.parse(item.created_at);
        return created >= day.getTime() && created < nextDay.getTime();
      }).length,
    };
  });

  return {
    openCases: data.cases.filter((item) => item.status === 'OPEN' || item.status === 'UNDER_REVIEW').length,
    pendingAppeals: data.appeals.filter((item) => item.status === 'PENDING').length,
    activeStrikes: data.strikes.filter((item) => item.status === 'ACTIVE' && Date.parse(item.issued_at) >= weekAgo).length,
    casesByType,
    casesPerWeek,
  };
}
