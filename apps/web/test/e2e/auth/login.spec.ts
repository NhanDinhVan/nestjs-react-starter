import type { Page } from '@playwright/test';

import {
  expectLoggedInAs,
  expectLoginPage,
  logIn,
  PASSWORD,
  registerUser,
  submitLogin,
} from '@test/helpers/auth';
import { createEmail } from '@test/helpers/mail';
import { expect, test } from '@test/helpers/test';

const LOGIN_ATTEMPT_LIMIT = 5;

test('refuses a wrong password, then accepts the right one', async ({ page }) => {
  const email = await registerUser();

  await logIn(page, email, 'wrong password');
  await expect(page.getByText('Wrong email or password.')).toBeVisible();

  await submitLogin(page, email, PASSWORD);
  await expectLoggedInAs(page, email);
});

test('stays logged out after logging out', async ({ page }) => {
  const email = await registerUser();

  await logIn(page, email);
  await page.getByRole('button', { name: 'Log out' }).click();
  await expectLoginPage(page);

  await page.reload();
  await expectLoginPage(page);
});

test('sends visitors to the page that fits them', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/login');

  const email = await registerUser();

  await submitLogin(page, email, PASSWORD);
  await expectLoggedInAs(page, email);

  await page.goto('/register');
  await expectLoggedInAs(page, email);
  await expect(page).toHaveURL('/');
});

test('notices that the session ended elsewhere', async ({ page }) => {
  const email = await registerUser();

  await logIn(page, email);
  await expectLoggedInAs(page, email);

  await page.context().clearCookies();
  await returnToTab(page);
  await expectLoginPage(page);
});

test('asks to wait after too many attempts', async ({ page }) => {
  const email = createEmail();

  await page.goto('/login');

  for (let attempt = 0; attempt < LOGIN_ATTEMPT_LIMIT; attempt++) {
    const answer = page.waitForResponse('/api/auth/login');

    await submitLogin(page, email, PASSWORD);
    await answer;
    await expect(page.getByText('Wrong email or password.')).toBeVisible();
  }

  await submitLogin(page, email, PASSWORD);
  await expect(page.getByText('Too many attempts. Wait a while')).toBeVisible();
});

test('recovers when the API could not be reached', async ({ page }) => {
  await page.route('/api/auth/me', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByText('Could not load your account.')).toBeVisible();

  await page.unroute('/api/auth/me');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expectLoginPage(page);
});

async function returnToTab(page: Page): Promise<void> {
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true })),
  );
}
