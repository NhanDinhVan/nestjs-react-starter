import { test as base } from '@playwright/test';

import { createIpAddress } from '@test/helpers/ip-address';

export { expect } from '@playwright/test';

/** Every test gets its own address, so tests do not use up each other's rate limits. */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.setExtraHTTPHeaders({ 'X-Forwarded-For': createIpAddress() });
    await provide(page);
  },
});
