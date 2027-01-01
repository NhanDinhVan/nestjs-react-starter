import { HttpStatus } from '@nestjs/common';
import type { Test } from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { ERROR_CODE } from '@base/contracts';
import { RedisClient } from '@infrastructures/redis/redis.client.js';
import {
  createEmail,
  createIpAddress,
  getMe,
  getInbox,
  PASSWORD,
  postForgotPassword,
  postLogin,
  postRegister,
  registerUser,
  waitForMail,
} from '@test/helpers/auth.js';
import { createTestApp, type TestApp } from '@test/helpers/create-test-app.js';

const MINUTE = 60 * 1000;

describe('Limits', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await app.close();
  });

  const sendFrom = (ip: string, request: Test) => request.set('X-Forwarded-For', ip);

  const failLogins = async (ip: string, email: string, count: number) => {
    for (let attempt = 0; attempt < count; attempt++) {
      await sendFrom(ip, postLogin(app, { email, password: 'wrong password' })).expect(
        HttpStatus.UNAUTHORIZED,
      );
    }
  };

  it('refuses the 6th login within 15 minutes, even with the right password', async () => {
    const [ip, email] = [createIpAddress(), createEmail()];

    await registerUser(app, email);
    await failLogins(ip, email, 5);

    const refused = await sendFrom(ip, postLogin(app, { email, password: PASSWORD }));

    expect(refused.status).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(refused.body.code).toBe(ERROR_CODE.TOO_MANY_REQUESTS);
    expect(refused.get('Set-Cookie')).toBeUndefined();
  });

  it('still lets the User log in from another IP address', async () => {
    const email = createEmail();

    await registerUser(app, email);
    await failLogins(createIpAddress(), email, 5);

    await postLogin(app, { email, password: PASSWORD }).expect(HttpStatus.OK);
  });

  it('allows logging in again after 15 minutes', async () => {
    const [ip, email] = [createIpAddress(), createEmail()];

    await registerUser(app, email);
    await failLogins(ip, email, 5);

    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 15 * MINUTE });

    await sendFrom(ip, postLogin(app, { email, password: PASSWORD })).expect(HttpStatus.OK);
  });

  it('remembers the attempts when the API restarts', async () => {
    const [ip, email] = [createIpAddress(), createEmail()];

    await failLogins(ip, email, 5);

    const restartedApp = await createTestApp();
    const login = postLogin(restartedApp, { email, password: PASSWORD });

    await sendFrom(ip, login).expect(HttpStatus.TOO_MANY_REQUESTS);
    await restartedApp.close();
  });

  it('lets only 5 of 20 simultaneous logins through', async () => {
    const [ip, email] = [createIpAddress(), createEmail()];
    const logins = Array.from({ length: 20 }, () =>
      sendFrom(ip, postLogin(app, { email, password: 'wrong password' })),
    );

    const responses = await Promise.all(logins);
    const checked = responses.filter(({ status }) => status === HttpStatus.UNAUTHORIZED);
    const refused = responses.filter(({ status }) => status === HttpStatus.TOO_MANY_REQUESTS);

    expect([checked.length, refused.length]).toEqual([5, 15]);
  });

  it('refuses logins but keeps Sessions working while Redis is down', async () => {
    const email = createEmail();
    const cookie = await registerUser(app, email);

    app.useLogger(false);
    const evaluate = vi
      .spyOn(app.get(RedisClient, { strict: false }), 'eval')
      .mockRejectedValue(new Error('connect ECONNREFUSED'));

    await postLogin(app, { email, password: PASSWORD }).expect(HttpStatus.SERVICE_UNAVAILABLE);
    await getMe(app, cookie).expect(HttpStatus.OK);

    evaluate.mockRestore();
  });

  it('counts different spellings of one address together', async () => {
    const [ip, email] = [createIpAddress(), createEmail()];

    await failLogins(ip, email, 3);
    await failLogins(ip, ` ${email.toUpperCase()}`, 2);

    await sendFrom(ip, postLogin(app, { email, password: PASSWORD })).expect(
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });

  it('sends at most 3 emails per hour to one address, whichever form is used', async () => {
    const email = createEmail();

    await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);
    // The API answers before it saves the User, and sends nothing to an unknown address.
    await waitForMail(app, email);

    await postForgotPassword(app, { email }).expect(HttpStatus.ACCEPTED);
    await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);

    await postForgotPassword(app, { email }).expect(HttpStatus.TOO_MANY_REQUESTS);
    await postRegister(app, { email }).expect(HttpStatus.TOO_MANY_REQUESTS);

    await waitForMail(app, email, 3);
  });

  it('accepts 10 email requests per hour from one IP address', async () => {
    const [ip, victim] = [createIpAddress(), createEmail()];

    for (let count = 0; count < 5; count++) {
      await sendFrom(ip, postRegister(app, { email: createEmail() })).expect(HttpStatus.ACCEPTED);
      await sendFrom(ip, postForgotPassword(app, { email: createEmail() })).expect(
        HttpStatus.ACCEPTED,
      );
    }

    for (let count = 0; count < 3; count++) {
      await sendFrom(ip, postRegister(app, { email: victim })).expect(HttpStatus.TOO_MANY_REQUESTS);
    }

    expect(getInbox(app).filter({ to: victim })).toHaveLength(0);
    await postRegister(app, { email: victim }).expect(HttpStatus.ACCEPTED);
  });

  it('keeps reporting an invalid address as invalid', async () => {
    const ip = createIpAddress();

    for (let count = 0; count < 11; count++) {
      await sendFrom(ip, postRegister(app, { email: 'not an address' })).expect(
        HttpStatus.BAD_REQUEST,
      );
    }
  });
});
