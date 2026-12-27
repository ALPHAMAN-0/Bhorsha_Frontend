import { AppShell } from '@/components/layout/app-shell';
import { OpsSocketProvider } from '@/features/realtime/ops-socket';
import { SosAlerts } from '@/features/sos/components/sos-alerts';

/** The ops console frame: header, user menu, the sidebar menu and the SOS alerts, which no page may hide. */
export default function OpsLayout({ children }: LayoutProps<'/ops'>) {
  return (
    <AppShell area="ops">
      <OpsSocketProvider>
        <SosAlerts />
        {children}
      </OpsSocketProvider>
    </AppShell>
  );
}
