import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/app/providers';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Bhorsha Support', template: '%s · Bhorsha Support' },
  description: 'SOS alerts, cases and safety review for Bhorsha support officers.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="min-h-dvh bg-slate-50 font-sans text-slate-900"><Providers>{children}</Providers></body></html>;
}
