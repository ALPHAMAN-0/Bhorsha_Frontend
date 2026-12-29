import { Suspense } from 'react';
import { OpsShell } from '@/components/layout/ops-shell';
import { OpsSocketProvider } from '@/features/realtime/ops-socket';
import { SosAlerts, SosFrame } from '@/features/sos/components/sos-alerts';
import { Prefetch } from '@/lib/api/prefetch';

/** The ops console frame: the menu with the user, and the SOS alerts, which no page may hide. */
export default function OpsLayout({ children }: LayoutProps<'/ops'>) {
  return (
    <OpsShell>
      <OpsSocketProvider>
        <SosFrame
          bar={
            <Suspense fallback={null}>
              <Prefetch>
                <SosAlerts />
              </Prefetch>
            </Suspense>
          }
        >
          {children}
        </SosFrame>
      </OpsSocketProvider>
    </OpsShell>
  );
}
