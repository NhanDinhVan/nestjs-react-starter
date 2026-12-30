import { defineConfig } from 'vitest/config';

import { TEST_DATABASE_URL } from './test/helpers/test-database.js';

export default defineConfig({
  // Reads the aliases from tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    globalSetup: './test/helpers/global-setup.ts',
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      WEB_URL: 'http://localhost:5173',
      // Never used: tests replace the transport with an in-memory inbox.
      SMTP_URL: 'smtp://localhost:1',
      MAIL_FROM: 'Source Base <no-reply@example.com>',
    },
    // Test files share one database, so they run one at a time.
    fileParallelism: false,
  },
});
