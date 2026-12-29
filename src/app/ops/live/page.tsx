import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LiveConsole } from '@/features/realtime/components/live-console';
import { LiveCanvas, LiveFrame } from '@/features/realtime/components/live-frame';
import { opsLiveRead } from '@/features/realtime/reads';
import { liveFloodsRead } from '@/features/zones/reads';
import { Prefetch } from '@/lib/api/prefetch';

export const metadata: Metadata = { title: 'Live map' };

/**
 * The numbers come with the page. The map is made in the browser: Leaflet needs one, and what it shows
 * changes every second (first GET /ops/live, then the /ops socket).
 */
export default function OpsLivePage() {
  return (
    <Suspense
      fallback={
        <LiveFrame fill>
          <LiveCanvas />
        </LiveFrame>
      }
    >
      <Prefetch reads={[opsLiveRead, liveFloodsRead]}>
        <LiveConsole />
      </Prefetch>
    </Suspense>
  );
}
