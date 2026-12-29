'use client';

import { LoaderCircle } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { apiStart, untilAwake } from '@/lib/api/wake';

/** Says why nothing happens yet, while the API starts (lib/api/wake.ts). At the bottom, because the rider's SOS button is at the top. */
export function ServerStarting() {
  const starting = useSyncExternalStore(apiStart.subscribe, apiStart.isStarting, () => false);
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
    if (quiet) fetch('/api/awake', { cache: 'no-store' }).catch(() => undefined);
    else void untilAwake();
  }, [quiet]);
  return null;
}
