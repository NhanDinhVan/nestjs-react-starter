import { HttpStatus } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ERROR_CODE } from '@base/contracts';
import { ERROR_MESSAGES } from '@commons/constants';
import { Session } from '@database/entities/auth';
import {
  createEmail,
  getMe,
  getSessionCookie,
  PASSWORD,
  postLogin,
  postLogout,
  postRegister,
  registerUser,
  waitForMail,
} from '@test/helpers/auth.js';
import { createTestApp, type TestApp } from '@test/helpers/create-test-app.js';

const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

describe('Log in and out', () => {
  let app: TestApp;
  let email: string;

  beforeAll(async () => {
    app = await createTestApp();
    email = createEmail();
    await registerUser(app, email);
  });

  afterAll(async () => {
    await app.close();
  });

  const login = async () =>
    getSessionCookie(await postLogin(app, { email, password: PASSWORD }).expect(HttpStatus.OK));

  it('logs in and returns the User without the password hash', async () => {
    const response = await postLogin(app, { email: email.toUpperCase(), password: PASSWORD });

    expect(response.status).toBe(HttpStatus.OK);
    expect(Object.keys(response.body).sort()).toEqual(['createdAt', 'email', 'id']);
    expect(response.body.email).toBe(email);
  });

  it('protects the cookie', async () => {
    const response = await postLogin(app, { email, password: PASSWORD });

    const [cookie] = response.get('Set-Cookie') ?? [];

    expect(cookie).toMatch(/^__Host-sid=/);
    expect(cookie).toMatch(/; HttpOnly/);
    expect(cookie).toMatch(/; Secure/);
    expect(cookie).toMatch(/; SameSite=Lax/);
  });

  it('gives the same answer for every reason to refuse', async () => {
    const pending = createEmail();

    await postRegister(app, { email: pending }).expect(HttpStatus.ACCEPTED);
    await waitForMail(app, pending);

    const answers = await Promise.all(
      [
        { email, password: 'wrong password' },
        { email: createEmail(), password: PASSWORD },
        { email: pending, password: PASSWORD },
      ].map((credentials) => postLogin(app, credentials)),
    );

    for (const answer of answers) {
      expect(answer.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(answer.body).toEqual({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: ERROR_MESSAGES.INVALID_CREDENTIALS,
        error: 'Unauthorized',
        code: ERROR_CODE.INVALID_CREDENTIALS,
      });
      expect(answer.get('Set-Cookie')).toBeUndefined();
    }
  });

  it('logs out one device at once and leaves the others', async () => {
    const [phone, laptop] = [await login(), await login()];

    await postLogout(app, phone).expect(HttpStatus.NO_CONTENT);

    const refused = await getMe(app, phone).expect(HttpStatus.UNAUTHORIZED);

    expect(refused.body.code).toBe(ERROR_CODE.NOT_LOGGED_IN);
    await getMe(app, laptop).expect(HttpStatus.OK);
  });

  it('accepts a log out without a Session', async () => {
    await postLogout(app).expect(HttpStatus.NO_CONTENT);
  });

  it('replaces the Session of a browser that logs in again', async () => {
    const first = await login();
    const second = getSessionCookie(
      await postLogin(app, { email, password: PASSWORD }, first).expect(HttpStatus.OK),
    );

    expect(second).not.toBe(first);
    await getMe(app, first).expect(HttpStatus.UNAUTHORIZED);
    await getMe(app, second).expect(HttpStatus.OK);
  });

  it.each([
    ['is still valid after 6 days without activity', HttpStatus.OK, { lastActiveAt: ago(6) }],
    ['ends after 7 days without activity', HttpStatus.UNAUTHORIZED, { lastActiveAt: ago(7) }],
    ['ends once its total lifetime is over', HttpStatus.UNAUTHORIZED, { expiresAt: ago(0) }],
  ])('has a Session that %s', async (_, status, change) => {
    const own = createEmail();
    const cookie = await registerUser(app, own);
    const { body } = await getMe(app, cookie).expect(HttpStatus.OK);

    await app.get(DataSource).getRepository(Session).update({ userId: body.id }, change);

    await getMe(app, cookie).expect(status);
  });

  it('starts a Session that lasts 30 days in total', async () => {
    const own = createEmail();
    const { body } = await getMe(app, await registerUser(app, own)).expect(HttpStatus.OK);

    const session = await app
      .get(DataSource)
      .getRepository(Session)
      .findOneByOrFail({ userId: body.id });

    expect(session.expiresAt.getTime() - session.createdAt.getTime()).toBe(30 * DAY);
  });

  it.each([
    ['login', () => postLogin(app, { email, password: PASSWORD })],
    ['register', () => postRegister(app, { email })],
    ['logout', () => postLogout(app)],
  ])('refuses %s from a page of another website', async (_, sendRequest) => {
    const response = await sendRequest()
      .set('Origin', 'https://evil.example')
      .set('Sec-Fetch-Site', 'cross-site');

    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(response.body.code).toBe(ERROR_CODE.CROSS_ORIGIN_REFUSED);
  });
});
