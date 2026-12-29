import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Point } from './types';

/** Where the phone is, and how sure it is of that. */
export type Fix = Point & { accuracyM: number };

interface WatchOptions {
  /** Go on while the phone is locked or another app is open. Only the Android app can. */
  background: boolean;
  onFix: (fix: Fix) => void;
  onError: (message: string) => void;
}

const BLOCKED =
  'Location is blocked. Allow it for this app in your phone settings.';
const GPS_ERRORS: Record<number, string> = {
  1: BLOCKED,
  2: 'Your phone cannot find its location. Move to open sky.',
  3: 'Your phone is slow to find its location. Move to open sky.',
};

/** Follows the phone's location until the function it returns is called. */
export function watchPosition(options: WatchOptions): () => void {
  return Capacitor.isNativePlatform()
    ? watchOnAndroid(options)
    : watchInBrowser(options);
}

function watchInBrowser({ onFix, onError }: WatchOptions): () => void {
  if (!('geolocation' in navigator)) {
    onError('This phone has no location.');
    return () => {};
  }
  const watch = navigator.geolocation.watchPosition(
    ({ coords }) =>
      onFix({
        lat: coords.latitude,
        lng: coords.longitude,
        accuracyM: Math.round(coords.accuracy),
      }),
    (error) => onError(GPS_ERRORS[error.code] ?? error.message),
    { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
  );
  return () => navigator.geolocation.clearWatch(watch);
}

let plugin: BackgroundGeolocationPlugin | undefined;

/** Android's own location service. In the background it must show a notification all the time. */
export function watchOnAndroid(
  { background, onFix, onError }: WatchOptions,
  gps: BackgroundGeolocationPlugin = (plugin ??=
    registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation')),
): () => void {
  let stopped = false;
  const watcher = gps.addWatcher(
    {
      requestPermissions: true,
      ...(background && {
        backgroundTitle: 'You are online',
        backgroundMessage: 'Bhorsha Ride uses your location to find you rides.',
      }),
    },
    (location, error) => {
      if (stopped) {
        return;
      }
      if (location) {
        onFix({
          lat: location.latitude,
          lng: location.longitude,
          accuracyM: Math.round(location.accuracy),
        });
      } else if (error) {
        onError(error.code === 'NOT_AUTHORIZED' ? BLOCKED : GPS_ERRORS[2]);
      }
    },
  );
  watcher.catch(() => onError(GPS_ERRORS[2]));
  return () => {
    stopped = true;
    watcher.then((id) => gps.removeWatcher({ id })).catch(() => {}); // it never started
  };
}
