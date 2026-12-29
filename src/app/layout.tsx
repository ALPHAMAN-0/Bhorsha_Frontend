import type { Metadata, Viewport } from 'next';
import { Geist_Mono, Hind_Siliguri, Plus_Jakarta_Sans } from 'next/font/google';
import { ServerStarting } from '@/components/layout/server-starting';
import { ServiceWorker } from '@/components/layout/service-worker';
import { Providers } from './providers';
import './globals.css';

const latin = Plus_Jakarta_Sans({ variable: '--font-latin', subsets: ['latin'] });
// Neither of these is preloaded: only names and messages in Bangla, and a few numbers, use them.
const bangla = Hind_Siliguri({ variable: '--font-bangla', subsets: ['bengali'], weight: ['400', '600'], preload: false });
const mono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'], preload: false });

export const metadata: Metadata = {
  title: { default: 'Bhorsha Ride · Fair rides for Dhaka', template: '%s · Bhorsha Ride' },
  description: 'Ride-hailing and seat sharing for Dhaka, with every fare capped at the BRTA legal ceiling.',
  appleWebApp: { capable: true, title: 'Bhorsha Ride' },
};

export const viewport: Viewport = { themeColor: '#0b7266' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${latin.variable} ${bangla.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full bg-page font-sans text-ink">
        <Providers>{children}</Providers>
        <ServerStarting />
        <ServiceWorker />
      </body>
    </html>
  );
}
