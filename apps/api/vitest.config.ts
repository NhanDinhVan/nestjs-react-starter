import { defineConfig } from 'vitest/config';

import { TEST_DATABASE_URL } from './test/helpers/test-database.js';

export default defineConfig({
  // Reads the "@src/" and "@test/" aliases from tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    globalSetup: './test/helpers/global-setup.ts',
    env: { DATABASE_URL: TEST_DATABASE_URL },
    // Test files share one database, so they run one at a time.
    fileParallelism: false,
  },
});
