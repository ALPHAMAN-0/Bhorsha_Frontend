import type { CapacitorConfig } from '@capacitor/cli';

try {
  process.loadEnvFile('.env.local');
} catch {
  // No .env.local: the app then uses the same default address as src/lib/client.ts.
}
const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

/** The driver app as an Android app: the static pages in out/ inside a web view (README ADR-004). */
const config: CapacitorConfig = {
  appId: 'app.bhorsha.driver',
  appName: 'Bhorsha Ride Driver',
  webDir: 'out',
  server: {
    // The pages live at https://localhost. A page on https cannot call an http API, so with a local
    // API they live at http://localhost. Add the same address to CORS_ORIGINS of the API.
    androidScheme: apiUrl.startsWith('http://') ? 'http' : 'https',
  },
  android: {
    // Without it, the location stops after 5 minutes in the background.
    useLegacyBridge: true,
  },
};

export default config;
