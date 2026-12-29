import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Providers } from './providers';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Bhorsha Ride · Safe rides for Dhaka', template: '%s · Bhorsha Ride' },
  description: 'Ride-hailing and seat sharing for Dhaka, with every fare capped at the BRTA legal ceiling.',
};

export const viewport: Viewport = { themeColor: '#14532d' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f7f8f5] font-sans text-[#10231b]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
