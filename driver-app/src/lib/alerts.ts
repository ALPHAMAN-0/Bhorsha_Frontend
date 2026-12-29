import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  type LocalNotificationsPlugin,
} from '@capacitor/local-notifications';
import { minutesWords, rideKind } from './offers';
import { formatTk } from './rides';
import type { Offer } from './types';

type Notifier = Pick<
  LocalNotificationsPlugin,
  'requestPermissions' | 'createChannel' | 'schedule' | 'cancel'
>;

/** One id: a new offer takes the place of the last one. */
const OFFER_ID = 1;
const CHANNEL = 'ride-offers';

/** Asked when the driver goes online, so they see why. A "no" does not stop them from driving. */
export async function askToNotify(
  phone: Notifier = LocalNotifications,
  isApp = Capacitor.isNativePlatform(),
): Promise<void> {
  if (!isApp) {
    return;
  }
  try {
    await phone.requestPermissions();
    await phone.createChannel({
      id: CHANNEL,
      name: 'Ride offers',
      description: 'A ride you can take, for a few seconds',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch (error) {
    console.warn('No notifications on this phone', error);
  }
}

/** The app is not on screen and a ride waits for an answer for only a few seconds. */
export async function tellOffer(
  offer: Offer,
  phone: Notifier = LocalNotifications,
): Promise<void> {
  await phone.schedule({
    notifications: [
      {
        id: OFFER_ID,
        channelId: CHANNEL,
        smallIcon: 'ic_notification',
        title: `New ride · ${formatTk(offer.fareTk)}`,
        body: `${rideKind(offer)}. Pickup ${minutesWords(offer.pickupEtaSeconds)} away. Open Bhorsha Ride to answer.`,
      },
    ],
  });
}

/** Answered or over: a driver must not open the app for a ride that is gone. */
export async function hideOffer(
  phone: Notifier = LocalNotifications,
): Promise<void> {
  await phone.cancel({ notifications: [{ id: OFFER_ID }] });
}
