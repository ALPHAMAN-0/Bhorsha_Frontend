import { AppShell } from '@/components/layout/app-shell';
import { SosButton } from '@/features/safety/components/sos-button';

/** The rider app frame: header, menu and the SOS button on every page. */
export default function RiderLayout({ children }: LayoutProps<'/rider'>) {
  return (
    <AppShell area="rider" actions={<SosButton size="sm" />}>
      {children}
    </AppShell>
  );
}
