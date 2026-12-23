import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * Two projects: *.test.ts runs in plain Node (logic, API clients, route handlers) and
 * *.test.tsx in jsdom (components). Both inherit the aliases and plugins below.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': src('./src'),
      // The real packages throw outside the Next.js bundler; tests only need them to be importable.
      'server-only': src('./test/empty.ts'),
      'client-only': src('./test/empty.ts'),
    },
  },
  test: {
    projects: [
      { test: { name: 'node', environment: 'node', include: ['src/**/*.test.ts'] } },
      {
        test: {
          name: 'components',
          environment: 'jsdom',
          setupFiles: ['./vitest.setup.ts'],
          include: ['src/**/*.test.tsx'],
        },
      },
    ],
  },
});
