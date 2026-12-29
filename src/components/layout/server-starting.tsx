'use client';

import { LoaderCircle } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { API_ORIGIN } from '@/features/realtime/config';
import { apiStart, untilAwake } from '@/lib/api/wake';

/**
 * One call from the visitor's own address, without any data. The host of the API refuses callers that
 * ask too often, and then does not wake the API up. The server of this app shares its address with others.
 */
function knock(): void {
  if (API_ORIGIN) fetch(`${API_ORIGIN}/api/v1`, { mode: 'no-cors', credentials: 'omit', cache: 'no-store' }).catch(() => undefined);
}

/** Says why nothing happens yet, while the API starts (lib/api/wake.ts). At the bottom, because the rider's SOS button is at the top. */
export function ServerStarting() {
  const starting = useSyncExternalStore(apiStart.subscribe, apiStart.isStarting, () => false);
  useEffect(() => {
    if (starting) knock();
  }, [starting]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center">
      {starting && (
        <p className="flex items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-float">
          <LoaderCircle className="size-5 shrink-0 animate-spin" aria-hidden />
          The server is starting. This takes about a minute, and the page goes on by itself.
        </p>
      )}
    </div>
  );
}

/** Wakes the API up while the visitor is still reading or typing. `quiet`: on a page that needs nothing from it. */
export function WakeApi({ quiet = false }: { quiet?: boolean }) {
  useEffect(() => {
    if (quiet) knock();
    else void untilAwake();
  }, [quiet]);
  return null;
}
