import { VEHICLE_LABEL, type VehicleType } from '@/features/fleet/types';
import { formatRelative, humanize } from '@/lib/format';
import type { LatLng } from '@/lib/geo';
import type { Sos } from './types';

/** An SOS stays on every ops page for this long, or until the officer has seen it. */
export const ALERT_MS = 30 * 60_000;

/** What still needs this officer's eyes. An SOS from a moment ahead (another clock) counts as just sent. */
export function openAlerts(items: Sos[], seen: readonly number[], now: number): Sos[] {
  return items.filter((sos) => now - Date.parse(sos.sent_at) < ALERT_MS && !seen.includes(sos.id));
}

/**
 * How soon to read the list again. The alert arrives before its email and SMS have gone out, so a new
 * one is followed closely; one that never says how it went is not.
 */
export function pollMs(items: Sos[], live: boolean, now: number): number {
  const sending = ({ email_status, sms_status, sent_at }: Sos) => (email_status === 'PENDING' || sms_status === 'PENDING') && now - Date.parse(sent_at) < 120_000;
  if (items.some(sending)) return 3_000;
  return live ? 60_000 : 15_000;
}

/** "2 minutes ago", never "in 10 seconds" when the officer's clock is behind. */
export const ago = (iso: string, now: number): string => formatRelative(iso, Math.max(now, Date.parse(iso)));

/** For the ops home: how many asked for help in the last 24 hours, and who was the last. */
export function dayText({ items, meta }: { items: Sos[]; meta: { total: number } }, now: number): string {
  const count = items.filter(({ sent_at }) => now - Date.parse(sent_at) < 24 * 60 * 60_000).length;
  if (count === 0) return 'Nobody asked for help in the last 24 hours.';
  // The list is only the newest page.
  const atLeast = count === items.length && meta.total > count ? 'At least ' : '';
  return `${atLeast}${count} in the last 24 hours. Newest: ${items[0].person.full_name}, ${ago(items[0].sent_at, now)}.`;
}

/** Which car to look for: "Car DHAKA METRO-GA 11-2345, driver Karim Uddin". */
export function rideText({ ride, person }: Pick<Sos, 'ride' | 'person'>): string {
  if (!ride) return 'Not on a ride';
  const vehicle = [VEHICLE_LABEL[ride.vehicle_type as VehicleType] ?? humanize(ride.vehicle_type), ride.vehicle_reg_no].filter(Boolean).join(' ');
  if (ride.driver_id === person.id) return `${vehicle}, they are the driver`;
  return `${vehicle}, ${ride.driver_name ? `driver ${ride.driver_name}` : 'no driver yet'}`;
}

export function placeText(position: Sos['position'], now: number): string {
  if (!position) return 'No position was sent';
  return position.source === 'DRIVER_LIVE' ? `The map shows where the driver was ${ago(position.at, now)}` : 'The map shows where the SOS was sent from';
}

/** Google Maps, because it opens as an app on a phone and can give directions. */
export const mapUrl = ({ lat, lng }: LatLng): string => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

export type DeliveryTone = 'green' | 'amber' | 'red' | 'gray';

/** Whether the email to the safety inbox and the text message to the emergency contact went out. */
export function deliveries({ email_status, sms_status, sms_to }: Pick<Sos, 'email_status' | 'sms_status' | 'sms_to'>): Array<{ text: string; tone: DeliveryTone }> {
  const sms = sms_to ? `SMS to ${sms_to}` : 'SMS';
  return [
    { PENDING: { text: 'Email on its way', tone: 'amber' as const }, SENT: { text: 'Email sent', tone: 'green' as const }, FAILED: { text: 'Email failed', tone: 'red' as const } }[email_status],
    {
      PENDING: { text: `${sms} on its way`, tone: 'amber' as const },
      SENT: { text: `${sms} sent`, tone: 'green' as const },
      FAILED: { text: `${sms} failed`, tone: 'red' as const },
      NO_CONTACT: { text: 'No emergency contact to text', tone: 'gray' as const },
    }[sms_status],
  ];
}

const seenKey = (officerId: number) => `bhorsha.sos.seen.${officerId}`;

/** The alerts that this officer has marked as seen in this tab. */
export function readSeen(officerId: number): number[] {
  try {
    const ids: unknown = JSON.parse(window.sessionStorage.getItem(seenKey(officerId)) ?? '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'number') : [];
  } catch {
    return []; // Storage is blocked, or holds something else: an alert shown twice is better than one missed.
  }
}

export function saveSeen(officerId: number, ids: number[]): void {
  try {
    window.sessionStorage.setItem(seenKey(officerId), JSON.stringify(ids.slice(-100)));
  } catch {
    // Then they come back after a reload.
  }
}
