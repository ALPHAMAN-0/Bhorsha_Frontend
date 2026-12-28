import type { SosAnswer } from './types';

/**
 * What the Bhorsha team knows of the place: the API follows the car only on a ride, otherwise it
 * has the place where the SOS was sent, if the phone gave one.
 */
export function placeWords(answer: SosAnswer): string {
  if (answer.ride_id !== null) {
    return 'The Bhorsha Ride team can follow your car live.';
  }
  return answer.lat === null
    ? 'Your phone gave no location. Call 999 and say where you are.'
    : 'The Bhorsha Ride team knows where you sent it from.';
}

/** How the text to the emergency contact went. */
export function contactWords({ status, to }: SosAnswer['sms']): {
  text: string;
  badge: string;
  look: 'online' | 'bad' | 'warn';
} {
  switch (status) {
    case 'SENT':
      return {
        text: to ? `Text sent to ${to}` : 'Text sent',
        badge: 'Told',
        look: 'online',
      };
    case 'FAILED':
      return {
        text: 'The text did not go out',
        badge: 'Not told',
        look: 'bad',
      };
    case 'NO_CONTACT':
      return {
        text: 'You have not added one',
        badge: 'No contact',
        look: 'warn',
      };
  }
}

/** A text message with the live link, for the driver to send to anyone. */
export const liveLinkSms = (url: string): string =>
  `sms:?body=${encodeURIComponent(`I need help. Follow me live: ${url}`)}`;
