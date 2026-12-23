import { AppShell } from '@/components/layout/app-shell';

/** The ops console frame: header, user menu and the sidebar menu. */
export default function OpsLayout({ children }: LayoutProps<'/ops'>) {
  return <AppShell area="ops">{children}</AppShell>;
}
