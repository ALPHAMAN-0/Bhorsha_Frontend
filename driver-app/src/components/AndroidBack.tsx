'use client';

import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useEffect } from 'react';

/** The phone's back button: the last page, and from the first page out of the app, still running. */
export function AndroidBack() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }
    const listener = App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        void App.minimizeApp();
      }
    });
    return () => void listener.then((handle) => handle.remove());
  }, []);
  return null;
}
