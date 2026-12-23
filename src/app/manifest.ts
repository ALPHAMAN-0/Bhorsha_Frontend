import type { MetadataRoute } from 'next';

/** Makes the app installable. It opens on "/", which sends each role to its own home (proxy.ts). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Bhorsha',
    short_name: 'Bhorsha',
    description: 'Fair rides for Dhaka: every fare is capped at the BRTA legal ceiling.',
    lang: 'en',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#0f766e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Book a ride', url: '/rider' },
      { name: 'My rides', url: '/rider/rides' },
    ],
  };
}
