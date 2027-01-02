import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { OpsShell } from '@support/components/ops-shell';
import { AuditLogs } from '@support/features/audit/components/audit-logs';
import type { AuditPreviewData } from '@support/features/audit/components/audit-logs';
import type { AuditLog } from '@support/features/audit/types';

export const metadata: Metadata = { title: 'Audit log preview' };
export const dynamic = 'force-dynamic';

type PreviewLog = AuditLog & { summary: string };

function sampleLog(log: PreviewLog): PreviewLog {
  return log;
}

const auditPreview: AuditPreviewData = {
  selectedId: 6,
  people: { 1: 'Bhorsha Admin', 20: 'Mahbuba Nasrin', 21: 'Mahmud Hasan' },
  logs: [
    sampleLog({ id: 1, user_id: 20, action: 'strike.issued', entity: 'strikes', entity_id: '8', summary: 'Gave strike 8 to Karim Mia', old_value: null, new_value: { reason: 'Asked for Tk 50 extra' }, ip_address: null, request_id: 'req_a14bd2', created_at: previewDate(0, 9, 58) }),
    sampleLog({ id: 2, user_id: 20, action: 'case.upheld', entity: 'support_cases', entity_id: '11', summary: 'Upheld case 11', old_value: { status: 'UNDER_REVIEW' }, new_value: { status: 'UPHELD' }, ip_address: null, request_id: 'req_b25ce3', created_at: previewDate(0, 9, 57) }),
    sampleLog({ id: 3, user_id: 1, action: 'driver.approved', entity: 'driver_profiles', entity_id: '14', summary: 'Approved driver Selim Reza', old_value: { verification: 'UNDER_REVIEW' }, new_value: { verification: 'VERIFIED' }, ip_address: '103.0.2.14', request_id: 'req_c36df4', created_at: previewDate(0, 8, 15) }),
    sampleLog({ id: 4, user_id: 21, action: 'case.assigned', entity: 'support_cases', entity_id: '8', summary: 'Took case 8', old_value: { assigned_to: null }, new_value: { assigned_to: 21 }, ip_address: null, request_id: 'req_d47eg5', created_at: previewDate(1, 17, 40) }),
    sampleLog({ id: 5, user_id: 20, action: 'case.assigned', entity: 'support_cases', entity_id: '7', summary: 'Took case 7', old_value: { assigned_to: null }, new_value: { assigned_to: 20 }, ip_address: null, request_id: 'req_e58fh6', created_at: previewDate(1, 15, 2) }),
    sampleLog({ id: 6, user_id: 1, action: 'fare_rule.updated', entity: 'fare_rules', entity_id: '2', summary: 'Changed the car fare', old_value: { each_km: 'Tk 24', first_2km: 'Tk 55' }, new_value: { each_km: 'Tk 25', first_2km: 'Tk 60' }, ip_address: '103.0.2.14', request_id: 'req_7f31c2', created_at: previewDate(14, 11, 20) }),
    sampleLog({ id: 7, user_id: 1, action: 'staff.created', entity: 'users', entity_id: '28', summary: 'Added staff Rezaul Karim', old_value: null, new_value: { role: 'SUPPORT' }, ip_address: '103.0.2.14', request_id: 'req_f69gi7', created_at: previewDate(16, 10, 5) }),
  ],
};

function previewDate(daysAgo: number, hour: number, minute: number): string {
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Dhaka' }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  const visibleDaysAgo = Math.min(daysAgo, Math.max(0, day - 1));
  return new Date(Date.UTC(year, month - 1, day - visibleDaysAgo, hour - 6, minute)).toISOString();
}

export default function AuditPreviewPage() {
  return <OpsShell previewOperator>
    <PageHeader title="Audit log" description="Every important change, and who made it. Nobody can edit this list." />
    <Suspense fallback={<Skeleton className="h-96 w-full" />}><AuditLogs previewData={auditPreview} /></Suspense>
  </OpsShell>;
}
