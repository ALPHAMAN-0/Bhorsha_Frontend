import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': src('./src'),
      // The real packages throw outside the Next.js bundler; tests only need them to be importable.
      'server-only': src('./test/empty.ts'),
      'client-only': src('./test/empty.ts'),
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
