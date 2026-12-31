import { expect } from '@playwright/test';

import { MAILPIT_URL } from '@test/helpers/urls';

const TEST_MAIL_DOMAIN = 'e2e.example.com';

export function createEmail(): string {
  return `${crypto.randomUUID()}@${TEST_MAIL_DOMAIN}`;
}

export async function waitForLink(email: string, subject: string): Promise<string> {
  const query = new URLSearchParams({ query: `to:"${email}" subject:"${subject}"` });
  let link: string | undefined;

  await expect(async () => {
    const response = await fetch(`${MAILPIT_URL}/view/latest.txt?${query}`);
    const text = await response.text();

    link = text.match(/http[^\s)]+/)?.[0];
    expect(link, `Link in the email "${subject}" to ${email}`).toBeDefined();
  }).toPass({ timeout: 10_000 });

  return link!;
}

/** Runs before the tests, so the emails of the last run stay readable in Mailpit. */
export async function deleteTestMails(): Promise<void> {
  const query = new URLSearchParams({ query: `to:${TEST_MAIL_DOMAIN}` });
  const response = await fetch(`${MAILPIT_URL}/api/v1/search?${query}`, { method: 'DELETE' });

  if (!response.ok) {
    throw new Error(`Mailpit answered ${response.status}`);
  }
}
