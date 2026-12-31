import { defineConfig, devices } from '@playwright/test';

import { SMTP_URL, WEB_URL } from './test/helpers/urls';

const API_URL = 'http://localhost:3900';

export default defineConfig({
  testDir: './test/e2e',
  globalSetup: './test/helpers/global-setup.ts',
  fullyParallel: true,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
  },
  // The built apps, on their own ports and database, so "pnpm dev" can keep running.
  webServer: [
    {
      command: 'pnpm db:reset-test && pnpm typeorm migration:run && pnpm start',
      cwd: '../api',
      url: `${API_URL}/api/health`,
      env: {
        NODE_ENV: 'production',
        PORT: new URL(API_URL).port,
        // Lets every test have its own address, so tests do not share a rate limit.
        TRUSTED_PROXY_COUNT: '1',
        DATABASE_URL: 'postgresql://app:app@localhost:5432/app_e2e_test',
        REDIS_URL: 'redis://localhost:6379/2',
        WEB_URL,
        SMTP_URL,
        MAIL_FROM: 'Source Base <no-reply@example.com>',
      },
    },
    {
      command: `pnpm preview --port ${new URL(WEB_URL).port} --strictPort`,
      url: WEB_URL,
      env: { API_URL },
    },
  ],
});
