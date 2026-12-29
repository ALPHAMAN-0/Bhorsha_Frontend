import type {
  BackgroundGeolocationPlugin,
  WatcherOptions,
} from '@capacitor-community/background-geolocation';
import { describe, expect, it, vi } from 'vitest';
import { watchOnAndroid } from './position';

type Callback = Parameters<BackgroundGeolocationPlugin['addWatcher']>[1];

function setup(background: boolean) {
  const calls: { options: WatcherOptions; callback: Callback }[] = [];
  const gps = {
    addWatcher: vi.fn(async (options: WatcherOptions, callback: Callback) => {
      calls.push({ options, callback });
      return 'watch-1';
    }),
    removeWatcher: vi.fn(async () => {}),
    openSettings: vi.fn(async () => {}),
  };
  const onFix = vi.fn();
  const onError = vi.fn();
  const stop = watchOnAndroid({ background, onFix, onError }, gps);
  return { ...calls[0], gps, onFix, onError, stop };
}

const location = {
  latitude: 23.79,
  longitude: 90.4,
  accuracy: 7.6,
  altitude: null,
  altitudeAccuracy: null,
  simulated: false,
  bearing: null,
  speed: null,
  time: null,
};

describe('the location on Android', () => {
  it('shows the notification that keeps it going only when it must go on in the background', () => {
    expect(setup(true).options.backgroundMessage).toMatch(/your location/);
    expect(setup(false).options.backgroundMessage).toBeUndefined();
  });

  it('gives each location, and says when it is not allowed', () => {
    const { callback, onFix, onError } = setup(true);
    callback(location);
    expect(onFix).toHaveBeenCalledWith({ lat: 23.79, lng: 90.4, accuracyM: 8 });
    callback(
      undefined,
      Object.assign(new Error('no'), { code: 'NOT_AUTHORIZED' }),
    );
    expect(onError).toHaveBeenCalledWith(expect.stringMatching(/blocked/));
  });

  it('stops, and is silent after that', async () => {
    const { callback, gps, onFix, stop } = setup(true);
    stop();
    callback(location);
    await vi.waitFor(() =>
      expect(gps.removeWatcher).toHaveBeenCalledWith({ id: 'watch-1' }),
    );
    expect(onFix).not.toHaveBeenCalled();
  });
});
