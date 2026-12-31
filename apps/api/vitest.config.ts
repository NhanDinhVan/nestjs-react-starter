import { defineConfig } from 'vitest/config';

import { TEST_DATABASE_URL, TEST_REDIS_URL } from './test/helpers/test-services.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    globalSetup: './test/helpers/global-setup.ts',
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      REDIS_URL: TEST_REDIS_URL,
      // Lets tests choose the address a request comes from.
      TRUSTED_PROXY_COUNT: '1',
      WEB_URL: 'http://localhost:5173',
      SMTP_URL: 'smtp://localhost:1',
      MAIL_FROM: 'Source Base <no-reply@example.com>',
    },
    // Test files share one database, so they run one at a time.
    fileParallelism: false,
  },
});
