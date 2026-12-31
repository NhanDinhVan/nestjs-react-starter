import { expectLoggedInAs, PASSWORD } from '@test/helpers/auth';
import { createEmail, waitForLink } from '@test/helpers/mail';
import { expect, test } from '@test/helpers/test';

test('registers through the link in the email', async ({ page }) => {
  const email = createEmail();

  await page.goto('/login');
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText(`Check your email: ${email}`)).toBeVisible();

  await page.goto(await waitForLink(email, 'Finish registering'));
  await page.getByLabel('New password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Save and log in' }).click();
  await expectLoggedInAs(page, email);

  await page.reload();
  await expectLoggedInAs(page, email);
});

test('explains what is wrong with the input', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Email').fill('not-an-address');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Enter a valid email address')).toBeVisible();

  await page.goto('/set-password?token=any');
  await page.getByLabel('New password').fill('too short');
  await page.getByRole('button', { name: 'Save and log in' }).click();
  await expect(page.getByText('Use at least 12 characters')).toBeVisible();
});

test('says so when the link has no token', async ({ page }) => {
  await page.goto('/set-password');

  await expect(page.getByRole('heading', { name: 'This link does not work' })).toBeVisible();
});
