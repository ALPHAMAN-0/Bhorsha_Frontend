import type { Role } from '@/lib/auth/roles';
import type { LatLng } from '@/lib/geo';

/** One item of GET /sos (Support and Admin): who needs help, how to reach them and where they are. */
export interface Sos {
  id: number;
  sent_at: string;
  person: { id: number; full_name: string; role: Role; phone: string };
  /** The ride as it was when the SOS was sent; its status is of now. */
  ride: {
    id: number;
    status: string;
    vehicle_type: string;
    vehicle_reg_no: string | null;
    driver_id: number | null;
    driver_name: string | null;
  } | null;
  /** DRIVER_LIVE: where the driver is now, while the ride is under way. SOS: where it was sent from. */
  position: (LatLng & { at: string; source: 'DRIVER_LIVE' | 'SOS' }) | null;
  /** The email to the safety inbox. */
  email_status: 'PENDING' | 'SENT' | 'FAILED';
  /** The text message to the sender's emergency contact, whose number is masked. */
  sms_status: 'PENDING' | 'SENT' | 'FAILED' | 'NO_CONTACT';
  sms_to: string | null;
}

/** Display-only extras for the offline SOS design preview. */
export interface SosPreviewDetails {
  driverPhone?: string;
  caseId?: number;
  vehicleName?: string;
  emergencyContactName?: string;
  people?: Array<{ name: string; subtitle: string }>;
  activity?: Array<{ time: string; text: string }>;
}
