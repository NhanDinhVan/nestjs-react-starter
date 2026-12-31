import { expect, type Page } from '@playwright/test';

import { createIpAddress } from '@test/helpers/ip-address';
import { createEmail, waitForLink } from '@test/helpers/mail';
import { WEB_URL } from '@test/helpers/urls';

export const PASSWORD = 'correct horse battery';

/** Calls the API directly, so the browser stays logged out. */
export async function registerUser(): Promise<string> {
  const email = createEmail();

  await postToApi('/auth/register', { email });

  const link = await waitForLink(email, 'Finish registering');
  const token = new URL(link).searchParams.get('token');

  await postToApi('/auth/set-password', { token, password: PASSWORD });

  return email;
}

export async function logIn(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto('/login');
  await submitLogin(page, email, password);
}

export async function submitLogin(page: Page, email: string, password: string): Promise<void> {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

export async function expectLoggedInAs(page: Page, email: string): Promise<void> {
  await expect(page.getByText(`Logged in as ${email}`)).toBeVisible();
}

export async function expectLoginPage(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
}

async function postToApi(path: string, body: object): Promise<void> {
  const response = await fetch(`${WEB_URL}/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': createIpAddress() },
    body: JSON.stringify(body),
  });

  expect(response.ok, `POST ${path} answered ${response.status}`).toBe(true);
}
