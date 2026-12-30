import { HttpStatus } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ERROR_CODE } from '@base/contracts';
import { ResetPasswordMail } from '@infrastructures/mail/mails/auth';
import {
  createEmail,
  getInbox,
  getLinkToken,
  getMe,
  getSessionCookie,
  PASSWORD,
  postForgotPassword,
  postLogin,
  postSetPassword,
  registerUser,
  waitForMail,
} from '@test/helpers/auth.js';
import { createTestApp, type TestApp } from '@test/helpers/create-test-app.js';

const NEW_PASSWORD = 'a completely new one';

describe('Password reset', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('changes the password, ends all Sessions and logs in on this device', async () => {
    const email = createEmail();
    const laptop = await registerUser(app, email);
    const phone = getSessionCookie(
      await postLogin(app, { email, password: PASSWORD }).expect(HttpStatus.OK),
    );

    await postForgotPassword(app, { email }).expect(HttpStatus.ACCEPTED);
    const mail = await waitForMail(app, email, 2);

    expect(mail.mail).toBe(ResetPasswordMail);
    await getMe(app, laptop).expect(HttpStatus.OK);

    const done = await postSetPassword(app, { token: getLinkToken(mail), password: NEW_PASSWORD });

    expect(done.status).toBe(HttpStatus.OK);

    await getMe(app, laptop).expect(HttpStatus.UNAUTHORIZED);
    await getMe(app, phone).expect(HttpStatus.UNAUTHORIZED);
    await getMe(app, getSessionCookie(done)).expect(HttpStatus.OK);
    await postLogin(app, { email, password: PASSWORD }).expect(HttpStatus.UNAUTHORIZED);
    await postLogin(app, { email, password: NEW_PASSWORD }).expect(HttpStatus.OK);
  });

  it('accepts a link once, even when two requests use it at the same moment', async () => {
    const email = createEmail();

    await registerUser(app, email);
    await postForgotPassword(app, { email }).expect(HttpStatus.ACCEPTED);
    const token = getLinkToken(await waitForMail(app, email, 2));

    const answers = await Promise.all(
      ['first new password', 'second new password'].map((password) =>
        postSetPassword(app, { token, password }),
      ),
    );

    expect(answers.map(({ status }) => status).sort()).toEqual([
      HttpStatus.OK,
      HttpStatus.BAD_REQUEST,
    ]);
    await postSetPassword(app, { token, password: NEW_PASSWORD }).expect(HttpStatus.BAD_REQUEST);
  });

  it('cancels the other links once one was used', async () => {
    const email = createEmail();

    await registerUser(app, email);
    await postForgotPassword(app, { email }).expect(HttpStatus.ACCEPTED);
    const first = getLinkToken(await waitForMail(app, email, 2));

    await postForgotPassword(app, { email }).expect(HttpStatus.ACCEPTED);
    const second = getLinkToken(await waitForMail(app, email, 3));

    await postSetPassword(app, { token: second, password: NEW_PASSWORD }).expect(HttpStatus.OK);

    const refused = await postSetPassword(app, { token: first, password: PASSWORD });

    expect(refused.status).toBe(HttpStatus.BAD_REQUEST);
    expect(refused.body.code).toBe(ERROR_CODE.INVALID_LINK);
  });

  it('answers the same for an unknown address but sends nothing', async () => {
    const [known, unknown] = [createEmail(), createEmail()];

    await registerUser(app, known);

    const toUnknown = await postForgotPassword(app, { email: unknown });
    const toKnown = await postForgotPassword(app, { email: known });

    expect(toUnknown.status).toBe(toKnown.status);
    expect(toUnknown.body).toEqual(toKnown.body);
    // The later request has been handled, so the earlier one has too.
    await waitForMail(app, known, 2);
    expect(getInbox(app).filter({ to: unknown })).toHaveLength(0);
  });
});
