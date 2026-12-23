import { AppShell } from '@/components/layout/app-shell';

/** The driver's pages on the web. Going online, offers and trips are in the driver app. */
export default function DriverLayout({ children }: LayoutProps<'/driver'>) {
  return <AppShell area="driver">{children}</AppShell>;
}
