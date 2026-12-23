import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ServiceWorker } from '@/components/layout/service-worker';
import { Providers } from './providers';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Bhorsha · Fair rides for Dhaka', template: '%s · Bhorsha' },
  description: 'Ride-hailing and seat sharing for Dhaka, with every fare capped at the BRTA legal ceiling.',
  appleWebApp: { capable: true, title: 'Bhorsha' },
};

export const viewport: Viewport = { themeColor: '#0f766e' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        <Providers>{children}</Providers>
        <ServiceWorker />
      </body>
    </html>
  );
}
