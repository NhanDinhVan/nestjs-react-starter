import { randomInt, randomUUID } from 'node:crypto';

import { HttpStatus } from '@nestjs/common';
import { type InMemoryMailTransport, MailTransport, type SentMail } from '@nestjs/mail';
import request, { type Response } from 'supertest';
import { expect, vi } from 'vitest';

import type { TestApp } from './create-test-app.js';

export const PASSWORD = 'correct horse battery';

export function postRegister(app: TestApp, body: object): request.Test {
  return post(app, '/api/auth/register', body);
}

export function postForgotPassword(app: TestApp, body: object): request.Test {
  return post(app, '/api/auth/forgot-password', body);
}

export function postSetPassword(app: TestApp, body: object): request.Test {
  return post(app, '/api/auth/set-password', body);
}

export function postLogin(app: TestApp, body: object, cookie?: string): request.Test {
  return post(app, '/api/auth/login', body, cookie);
}

export function postLogout(app: TestApp, cookie?: string): request.Test {
  return post(app, '/api/auth/logout', {}, cookie);
}

export function getMe(app: TestApp, cookie: string): request.Test {
  return request(app.getHttpServer()).get('/api/auth/me').set('Cookie', cookie);
}

function post(app: TestApp, path: string, body: object, cookie = ''): request.Test {
  return request(app.getHttpServer())
    .post(path)
    .set('Cookie', cookie)
    .set('X-Forwarded-For', createIpAddress())
    .send(body);
}

/** Every request gets its own address, so only tests that set one reach the limits. */
export function createIpAddress(): string {
  return `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;
}

export function createEmail(): string {
  return `${randomUUID()}@example.com`;
}

export function getInbox(app: TestApp): InMemoryMailTransport {
  return app.get<InMemoryMailTransport>(MailTransport);
}

export function getSessionCookie(response: Response): string {
  const [cookie = ''] = response.get('Set-Cookie') ?? [];

  return cookie.split(';')[0] ?? '';
}

export function waitForMail(app: TestApp, to: string, count = 1): Promise<SentMail> {
  return vi.waitFor(() => {
    const mails = getInbox(app).filter({ to });
    const mail = mails.at(-1);

    if (!mail || mails.length !== count) {
      throw new Error(`Expected ${count} emails to ${to}, found ${mails.length}`);
    }

    return mail;
  });
}

export function getLinkToken(mail: SentMail): string {
  const token = mail.link().searchParams.get('token');

  if (!token) {
    throw new Error('The email has no link');
  }

  return token;
}

export async function registerUser(app: TestApp, email: string): Promise<string> {
  await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);

  const mail = await waitForMail(app, email);
  const response = await postSetPassword(app, { token: getLinkToken(mail), password: PASSWORD });

  expect(response.status).toBe(HttpStatus.OK);

  return getSessionCookie(response);
}
