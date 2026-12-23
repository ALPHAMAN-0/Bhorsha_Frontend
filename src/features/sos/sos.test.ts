import { describe, expect, it } from 'vitest';
import { ago, ALERT_MS, dayText, deliveries, mapUrl, openAlerts, placeText, pollMs, rideText } from './sos';
import type { Sos } from './types';

const now = Date.parse('2026-12-24T10:00:00Z');
const sentAgo = (ms: number) => new Date(now - ms).toISOString();
const sos = (patch: Partial<Sos> = {}): Sos => ({
  id: 77,
  sent_at: sentAgo(60_000),
  person: { id: 3, full_name: 'Nusrat Jahan', role: 'RIDER', phone: '+8801711000003' },
  ride: { id: 105, status: 'IN_PROGRESS', vehicle_type: 'CAR', vehicle_reg_no: 'DHAKA METRO-GA 11-2345', driver_id: 5, driver_name: 'Karim Uddin' },
  position: { lat: 23.78, lng: 90.4, at: sentAgo(20_000), source: 'DRIVER_LIVE' },
  email_status: 'SENT',
  sms_status: 'SENT',
  sms_to: '+8801•••••0199',
  ...patch,
});

describe('the alerts that are shown', () => {
  it('are those of the last 30 minutes that were not seen', () => {
    const items = [sos({ id: 4 }), sos({ id: 3 }), sos({ id: 2, sent_at: sentAgo(ALERT_MS - 1) }), sos({ id: 1, sent_at: sentAgo(ALERT_MS) })];
    expect(openAlerts(items, [3], now).map(({ id }) => id)).toEqual([4, 2]);
  });

  it('include one from a moment ahead, when the clocks differ', () => {
    const early = sos({ sent_at: sentAgo(-90_000) });
    expect(openAlerts([early], [], now)).toHaveLength(1);
    expect(ago(early.sent_at, now)).toBe('now');
    expect(ago(sentAgo(120_000), now)).toBe('2 minutes ago');
  });
});

describe('how soon the list is read again', () => {
  it('sooner without the socket', () => {
    expect(pollMs([sos()], true, now)).toBe(60_000);
    expect(pollMs([], false, now)).toBe(15_000);
  });

  it('at once while the email or the SMS of a new alert is on its way, but not for ever', () => {
    expect(pollMs([sos({ email_status: 'PENDING' })], true, now)).toBe(3_000);
    expect(pollMs([sos({ sms_status: 'PENDING' })], false, now)).toBe(3_000);
    expect(pollMs([sos({ sms_status: 'PENDING', sent_at: sentAgo(120_000) })], true, now)).toBe(60_000);
  });
});

describe('the summary on the ops home', () => {
  const day = 24 * 60 * 60_000;
  const text = (items: Sos[], total = items.length) => dayText({ items, meta: { total } }, now);

  it('counts the last 24 hours and names the newest', () => {
    expect(text([sos(), sos({ sent_at: sentAgo(day - 1) }), sos({ sent_at: sentAgo(day) })])).toBe('2 in the last 24 hours. Newest: Nusrat Jahan, 1 minute ago.');
    expect(text([sos({ sent_at: sentAgo(day) })])).toBe('Nobody asked for help in the last 24 hours.');
    expect(text([])).toBe('Nobody asked for help in the last 24 hours.');
  });

  it('does not claim to know the count when there are more pages', () => {
    expect(text([sos(), sos()], 50)).toMatch(/^At least 2 in/);
    expect(text([sos(), sos({ sent_at: sentAgo(day) })], 50)).toMatch(/^1 in/);
  });
});

describe('what an alert says', () => {
  it('which car to look for', () => {
    expect(rideText(sos())).toBe('Car DHAKA METRO-GA 11-2345, driver Karim Uddin');
    expect(rideText(sos({ ride: { ...sos().ride!, vehicle_reg_no: null, driver_id: null, driver_name: null } }))).toBe('Car, no driver yet');
    expect(rideText(sos({ person: { ...sos().person, id: 5, role: 'DRIVER' } }))).toBe('Car DHAKA METRO-GA 11-2345, they are the driver');
    expect(rideText(sos({ ride: null }))).toBe('Not on a ride');
  });

  it('what the map shows', () => {
    expect(placeText(sos().position, now)).toBe('The map shows where the driver was 20 seconds ago');
    expect(placeText({ ...sos().position!, source: 'SOS' }, now)).toBe('The map shows where the SOS was sent from');
    expect(placeText(null, now)).toBe('No position was sent');
    expect(mapUrl({ lat: 23.78, lng: 90.4 })).toBe('https://www.google.com/maps/search/?api=1&query=23.78,90.4');
  });

  it('whether help was told', () => {
    expect(deliveries(sos()).map(({ text }) => text)).toEqual(['Email sent', 'SMS to +8801•••••0199 sent']);
    expect(deliveries(sos({ email_status: 'FAILED', sms_status: 'NO_CONTACT', sms_to: null }))).toEqual([
      { text: 'Email failed', tone: 'red' },
      { text: 'No emergency contact to text', tone: 'gray' },
    ]);
  });
});
