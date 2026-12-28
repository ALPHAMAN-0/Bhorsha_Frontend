'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { useSession } from '@/features/identity/hooks';
import { humanize } from '@/lib/format';
import { supportDashboardStats } from '../dashboard';
import type { SupportDashboardData } from '../dashboard';
import { useSupportDashboard } from '../hooks';

export function SupportDashboard({ previewData }: { previewData?: SupportDashboardData }) {
  const session = useSession(!previewData);
  const dashboard = useSupportDashboard(!previewData && (session.data?.role === 'SUPPORT' || session.data?.role === 'ADMIN'));
  const data = previewData ?? dashboard.data;
  const stats = useMemo(() => data ? supportDashboardStats(data) : null, [data]);

  if (!previewData && (session.isPending || dashboard.isPending)) return <DashboardLoading />;
  if (!previewData && (!session.data || (session.data.role !== 'SUPPORT' && session.data.role !== 'ADMIN'))) {
    return <Alert tone="warning" title="Support access required">Sign in with a support officer or admin account to view this dashboard.</Alert>;
  }
  if ((!previewData && dashboard.error) || !stats || !data) return <Card><CardBody className="space-y-3"><ErrorAlert error={dashboard.error} title="Could not load support dashboard data" /><Button variant="secondary" onClick={() => void dashboard.refetch()}>Try again</Button></CardBody></Card>;

  const hasCases = data.cases.length > 0;
  const maxDay = Math.max(1, ...stats.casesPerWeek.map(({ count }) => count));
  const maxType = Math.max(1, ...stats.casesByType.map(({ count }) => count));

  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3">
      <MetricCard label="Open cases" value={stats.openCases} href="/ops/cases?status=OPEN" />
      <MetricCard label="Pending appeals" value={stats.pendingAppeals} href="/ops/appeals?status=PENDING" />
      <MetricCard label="Active strikes issued this week" value={stats.activeStrikes} href="/ops/strikes?status=ACTIVE" />
    </div>
    {!hasCases && <Card><EmptyState title="No case data yet" description="Charts will show case activity when reports are available." action={<Link className="text-sm font-medium text-teal-800 underline" href="/ops/cases">Open case queue</Link>} /></Card>}
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader title="Cases opened" description="Daily counts from the latest cases returned by the API." />
        {hasCases ? <CardBody><div className="flex h-48 items-end gap-2" role="img" aria-label={`Cases opened in the last seven days: ${stats.casesPerWeek.map(({ label, count }) => `${label} ${count}`).join(', ')}`}>
          {stats.casesPerWeek.map(({ label, count }) => <div key={label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="text-xs font-medium text-slate-700">{count}</span><div className="w-full max-w-12 rounded-t-md bg-teal-700" style={{ height: `${count === 0 ? 2 : Math.max(10, (count / maxDay) * 128)}px` }} /><span className="text-[11px] text-slate-500">{label}</span></div>)}
        </div></CardBody> : <CardBody><EmptyState title="No cases to chart" /></CardBody>}
      </Card>
      <Card>
        <CardHeader title="Cases by type" description="Counts by report category." />
        {hasCases ? <CardBody className="space-y-4">{stats.casesByType.map(({ type, count }) => <div key={type} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-3"><span className="text-xs text-slate-600">{type}</span><div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-700" style={{ width: `${count === 0 ? 0 : Math.max(4, (count / maxType) * 100)}%` }} /></div><span className="text-right text-xs font-medium text-slate-800">{count}</span></div>)}</CardBody> : <CardBody><EmptyState title="No cases to chart" /></CardBody>}
      </Card>
    </div>
    <Card><CardHeader title="Support tools" description="Continue to an operations page." /><CardBody className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{[
      ['/ops/sos', 'SOS alerts'], ['/ops/cases', 'Case queue'], ['/ops/support', 'My support cases'], ['/ops/strikes', 'Strikes'], ['/ops/appeals', 'Appeals'], ['/ops/audit-logs', 'Audit log'],
    ].map(([href, label]) => <Link key={href} href={href} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-teal-800 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-700">{humanize(label)}</Link>)}</CardBody></Card>
  </div>;
}

function MetricCard({ label, value, href }: { label: string; value: number; href: string }) {
  return <Link href={href} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p></Link>;
}

function DashboardLoading() {
  return <div className="space-y-4" aria-busy><div className="grid gap-3 sm:grid-cols-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div><div className="grid gap-4 xl:grid-cols-2">{[1, 2].map((item) => <Skeleton key={item} className="h-72" />)}</div></div>;
}
