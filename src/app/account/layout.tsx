import { AppShell } from '@/components/layout/app-shell';

/** The account pages, the same for every role. */
export default function AccountLayout({ children }: LayoutProps<'/account'>) {
  return <AppShell area="account">{children}</AppShell>;
}
