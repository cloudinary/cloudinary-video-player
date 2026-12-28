import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// The full tests (before a release) run all three engines: VITEST_BROWSERS=chromium,firefox,webkit
const browsers = (process.env.VITEST_BROWSERS ?? 'chromium').split(',') as Array<'chromium' | 'firefox' | 'webkit'>;

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['test/unit/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        // A CommonJS package that only a lazy feature imports: optimized before the first test, not during it
        optimizeDeps: { include: ['cloudinary-video-analytics'] },
        test: {
          name: 'browser',
          include: ['test/browser/**/*.test.ts'],
          setupFiles: ['test/browser/setup/no-analytics.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: browsers.map((browser) => ({ browser })),
          },
        },
      },
    ],
  },
});
