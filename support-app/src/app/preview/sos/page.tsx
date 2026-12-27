import type { Metadata } from 'next';
import { OpsShell } from '@support/components/ops-shell';
import { PageHeader } from '@/components/layout/page-header';
import { SosDetail } from '@support/features/sos/components/sos-detail';
import type { Sos } from '@support/features/sos/types';

export const metadata: Metadata = { title: 'SOS preview' };

export default function SosPreviewPage() {
  const now = Date.now();
  const sos: Sos = {
    id: 12,
    sent_at: new Date(now - 40_000).toISOString(),
    person: { id: 8, full_name: 'Nusrat Jahan', role: 'RIDER', phone: '+8801711000003' },
    ride: {
      id: 4,
      status: 'IN_PROGRESS',
      vehicle_type: 'CAR',
      vehicle_reg_no: 'Dhaka Metro Ga 14-2087',
      driver_id: 14,
      driver_name: 'Jamal Hossain',
    },
    position: { lat: 23.7937, lng: 90.4066, at: new Date(now - 3_000).toISOString(), source: 'DRIVER_LIVE' },
    email_status: 'SENT',
    sms_status: 'SENT',
    sms_to: '+88017•••••678',
  };

  return (
    <OpsShell>
      <PageHeader title="SOS alert preview" description="Sample data for checking the O04 page layout." />
      <SosDetail sos={sos} now={now} backHref="/preview/sos" />
    </OpsShell>
  );
}
