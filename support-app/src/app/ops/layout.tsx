import type { ReactNode } from 'react';
import { OpsShell } from '@nasrin/components/ops-shell';
import { OpsSocketProvider } from '@/features/realtime/ops-socket';

export default function OpsLayout({ children }: { children: ReactNode }) {
  return <OpsSocketProvider><OpsShell>{children}</OpsShell></OpsSocketProvider>;
}
