import { HttpStatus } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ERROR_CODE } from '@base/contracts';
import { EmailToken } from '@database/entities/auth';
import { User } from '@database/entities/users';
import { AlreadyRegisteredMail, FinishRegistrationMail } from '@infrastructures/mail/mails/auth';
import {
  createEmail,
  getInbox,
  getLinkToken,
  getMe,
  getSessionCookie,
  PASSWORD,
  postForgotPassword,
  postLogin,
  postRegister,
  postSetPassword,
  registerUser,
  waitForMail,
} from '@test/helpers/auth.js';
import { createTestApp, type TestApp } from '@test/helpers/create-test-app.js';

const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

describe('Register', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('sends a link, sets the password and logs in', async () => {
    const email = createEmail();

    const registered = await postRegister(app, { email: `  ${email.toUpperCase()} ` });

    expect(registered.status).toBe(HttpStatus.ACCEPTED);
    expect(registered.body).toEqual({});

    const mail = await waitForMail(app, email);

    expect(mail.mail).toBe(FinishRegistrationMail);
    expect(mail.text).toContain('http://localhost:5173/set-password?token=');

    const done = await postSetPassword(app, { token: getLinkToken(mail), password: PASSWORD });

    expect(done.status).toBe(HttpStatus.OK);
    expect(done.body).toEqual({
      id: expect.any(String),
      email,
      createdAt: expect.stringMatching(/^\d{4}-.*Z$/),
    });

    const current = await getMe(app, getSessionCookie(done)).expect(HttpStatus.OK);

    expect(current.body).toEqual(done.body);
  });

  it('sends a new link to a Pending user, whichever form they use', async () => {
    const email = createEmail();

    await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);
    await waitForMail(app, email);

    await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);
    expect((await waitForMail(app, email, 2)).mail).toBe(FinishRegistrationMail);

    await postForgotPassword(app, { email }).expect(HttpStatus.ACCEPTED);
    expect((await waitForMail(app, email, 3)).mail).toBe(FinishRegistrationMail);
  });

  it('tells a User that they are already registered and changes nothing', async () => {
    const email = createEmail();
    const cookie = await registerUser(app, email);

    const answer = await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);

    expect(answer.body).toEqual({});

    expect((await waitForMail(app, email, 2)).mail).toBe(AlreadyRegisteredMail);
    await getMe(app, cookie).expect(HttpStatus.OK);
    await postLogin(app, { email, password: PASSWORD }).expect(HttpStatus.OK);
  });

  it('gives no access to someone who registers the address of another person', async () => {
    const email = createEmail();
    const attack = await postRegister(app, { email, password: 'chosen by attacker' });

    expect(attack.status).toBe(HttpStatus.ACCEPTED);
    expect(attack.get('Set-Cookie')).toBeUndefined();

    await postLogin(app, { email, password: 'chosen by attacker' }).expect(HttpStatus.UNAUTHORIZED);
    const token = getLinkToken(await waitForMail(app, email));

    await postSetPassword(app, { token, password: PASSWORD }).expect(HttpStatus.OK);
    await postLogin(app, { email, password: 'chosen by attacker' }).expect(HttpStatus.UNAUTHORIZED);
  });

  it('creates one User when the same address registers twice at once', async () => {
    const email = createEmail();

    await Promise.all([postRegister(app, { email }), postRegister(app, { email })]);
    await waitForMail(app, email, 2);

    expect(await app.get(DataSource).getRepository(User).countBy({ email })).toBe(1);
  });

  it.each([
    ['a link that does not exist', () => 'x'.repeat(43)],
    ['a malformed link', () => 'nonsense'],
  ])('refuses %s', async (_, token) => {
    const response = await postSetPassword(app, { token: token(), password: PASSWORD });

    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    expect(response.body.code).toBe(ERROR_CODE.INVALID_LINK);
  });

  it('refuses an expired link', async () => {
    const email = createEmail();

    await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);
    const token = getLinkToken(await waitForMail(app, email));

    await app
      .get(DataSource)
      .getRepository(EmailToken)
      .update({ email }, { expiresAt: new Date(Date.now() - 1000) });

    const response = await postSetPassword(app, { token, password: PASSWORD }).expect(
      HttpStatus.BAD_REQUEST,
    );

    expect(response.body.code).toBe(ERROR_CODE.INVALID_LINK);
  });

  it('keeps the link usable after a password that is too short', async () => {
    const email = createEmail();

    await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);
    const token = getLinkToken(await waitForMail(app, email));

    const refused = await postSetPassword(app, { token, password: 'too short' }).expect(
      HttpStatus.BAD_REQUEST,
    );

    expect(refused.body.code).toBe(ERROR_CODE.INVALID_INPUT);
    expect(JSON.stringify(refused.body)).not.toContain('too short');

    await postSetPassword(app, { token, password: PASSWORD }).expect(HttpStatus.OK);
  });

  it('refuses an invalid address without sending anything', async () => {
    const before = getInbox(app).mails.length;
    const response = await postRegister(app, { email: 'not an address' }).expect(
      HttpStatus.BAD_REQUEST,
    );

    expect(response.body.code).toBe(ERROR_CODE.INVALID_INPUT);
    expect(getInbox(app).mails).toHaveLength(before);
  });

  it('removes Pending users after 7 days, unless they have a valid link', async () => {
    const [abandoned, recent] = [createEmail(), createEmail()];
    const [withLink, registered] = [createEmail(), createEmail()];
    const users = app.get(DataSource).getRepository(User);
    const emailTokens = app.get(DataSource).getRepository(EmailToken);

    await registerUser(app, registered);

    for (const email of [abandoned, recent, withLink]) {
      await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);
      await waitForMail(app, email);
    }

    await users.update({ email: In([abandoned, withLink, registered]) }, { createdAt: ago(8) });
    await users.update({ email: recent }, { createdAt: ago(6) });
    await emailTokens.update({ email: In([abandoned, recent]) }, { expiresAt: ago(0) });

    const newcomer = createEmail();

    await postRegister(app, { email: newcomer }).expect(HttpStatus.ACCEPTED);
    await waitForMail(app, newcomer);

    const remaining = await users.findBy({
      email: In([abandoned, recent, withLink, registered]),
    });

    expect(remaining.map(({ email }) => email).sort()).toEqual(
      [recent, withLink, registered].sort(),
    );
  });
});
