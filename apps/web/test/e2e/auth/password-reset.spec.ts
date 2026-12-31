import { expectLoggedInAs, logIn, PASSWORD, registerUser } from '@test/helpers/auth';
import { waitForLink } from '@test/helpers/mail';
import { expect, test } from '@test/helpers/test';

const NEW_PASSWORD = 'a different long password';

test('replaces the password, and the link works only once', async ({ page }) => {
  const email = await registerUser();

  await page.goto('/login');
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await expect(page.getByRole('heading', { name: 'Choose a new password' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send link' }).click();
  await expect(page.getByText(`Check your email: ${email}`)).toBeVisible();

  const link = await waitForLink(email, 'Reset your password');

  await page.goto(link);
  await page.getByLabel('New password').fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Save and log in' }).click();
  await expectLoggedInAs(page, email);

  await page.goto(link);
  await page.getByLabel('New password').fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Save and log in' }).click();
  await expect(page.getByRole('heading', { name: 'This link does not work' })).toBeVisible();

  await page.context().clearCookies();
  await logIn(page, email, PASSWORD);
  await expect(page.getByText('Wrong email or password.')).toBeVisible();

  await logIn(page, email, NEW_PASSWORD);
  await expectLoggedInAs(page, email);
});
