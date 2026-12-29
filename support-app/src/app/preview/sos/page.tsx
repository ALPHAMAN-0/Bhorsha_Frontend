import type { Metadata } from 'next';
import { OpsShell } from '@support/components/ops-shell';
import { SosDetail } from '@support/features/sos/components/sos-detail';
import type { Sos, SosPreviewDetails } from '@support/features/sos/types';

export const metadata: Metadata = { title: 'SOS preview' };

export default function SosPreviewPage() {
  const now = Date.parse('2026-12-28T03:44:40.000Z');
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
  const preview: SosPreviewDetails = {
    driverPhone: '+8801511000006',
    caseId: 12,
    vehicleName: 'Toyota Axio, white',
    emergencyContactName: 'Salma Jahan',
    people: [
      { name: 'Nusrat Jahan', subtitle: 'Rider, 24 rides' },
      { name: 'Jamal Hossain', subtitle: 'Driver, trust 84, 1 strike' },
      { name: 'Tanvir Rahman', subtitle: 'Co-rider, joins at Mohakhali' },
    ],
    activity: [
      { time: '11:04', text: 'Nusrat held the SOS button for 3 seconds' },
      { time: '11:04', text: 'Message with a live link sent to Salma, emergency contact' },
      { time: '11:03', text: 'Ride left the planned route by 400 m' },
      { time: '10:52', text: 'Picked up in Banani with the right PIN' },
    ],
  };

  return <OpsShell previewOperator><SosDetail sos={sos} now={now} preview={preview} /></OpsShell>;
}
