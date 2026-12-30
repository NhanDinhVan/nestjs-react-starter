import { defineConfig } from 'vitest/config';

import { TEST_DATABASE_URL } from './test/database.js';

export default defineConfig({
  // Reads the "@/" alias from tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    globalSetup: './test/global-setup.ts',
    env: { DATABASE_URL: TEST_DATABASE_URL },
    // Test files share one database, so they run one at a time.
    fileParallelism: false,
  },
});
