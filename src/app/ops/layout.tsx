import { AppShell } from '@/components/layout/app-shell';
import { OpsSocketProvider } from '@/features/realtime/ops-socket';

/** The main ops frame; its live views share one socket connection. */
export default function OpsLayout({ children }: LayoutProps<'/ops'>) {
  return (
    <AppShell area="ops">
      <OpsSocketProvider>
        {children}
      </OpsSocketProvider>
    </AppShell>
  );
}
