import { AppShell } from '@/components/layout/app-shell';
import { RiderSosButton } from '@/features/safety/components/rider-sos-button';

/** The rider app frame: header, menu and the SOS button on every page. */
export default function RiderLayout({ children }: LayoutProps<'/rider'>) {
  return (
    <AppShell area="rider" actions={<RiderSosButton />}>
      {children}
    </AppShell>
  );
}
