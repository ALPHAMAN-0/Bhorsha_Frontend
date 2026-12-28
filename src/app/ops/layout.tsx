import { OpsShell } from '@/components/layout/ops-shell';
import { OpsSocketProvider } from '@/features/realtime/ops-socket';
import { SosAlerts } from '@/features/sos/components/sos-alerts';

/** The ops console frame: the menu with the user, and the SOS alerts, which no page may hide. */
export default function OpsLayout({ children }: LayoutProps<'/ops'>) {
  return (
    <OpsShell>
      <OpsSocketProvider>
        <SosAlerts />
        {children}
      </OpsSocketProvider>
    </OpsShell>
  );
}
