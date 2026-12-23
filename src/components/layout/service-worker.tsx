'use client';

import { useEffect } from 'react';

/** Registers public/sw.js, the offline page of the installed app. Not in development, where it would hide restarts. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {
      // The app works without it; only the offline page is missing.
    });
  }, []);
  return null;
}
