import { getQueueToken } from '@nestjs/bullmq';
import { HttpStatus } from '@nestjs/common';
import { MailError } from '@nestjs/mail';
import type { Queue } from 'bullmq';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { MAIL_RETRY } from '@commons/constants';
import { QUEUE_NAME } from '@commons/enums';
import type { MailJobData } from '@commons/interfaces';
import { createEmail, getInbox, postRegister, waitForMail } from '@test/helpers/auth.js';
import { createTestApp, type TestApp } from '@test/helpers/create-test-app.js';

describe('Mail queue', () => {
  let app: TestApp;
  let mailQueue: Queue<MailJobData>;

  beforeAll(async () => {
    app = await createTestApp();
    app.useLogger(false);
    mailQueue = app.get(getQueueToken(QUEUE_NAME.MAIL), { strict: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('keeps an email that could not be sent, and sends it later', async () => {
    const email = createEmail();
    const send = failToSendOnce(new Error('connect ECONNREFUSED'));

    await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);

    const job = await vi.waitFor(async () => {
      const [delayedJob] = await mailQueue.getDelayed();

      expect(delayedJob).toBeDefined();

      return delayedJob!;
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(job.data.to).toBe(email);
    expect(job.delay).toBeGreaterThanOrEqual(MAIL_RETRY.backoff.delay / 2);
    expect(job.delay).toBeLessThanOrEqual(MAIL_RETRY.backoff.delay);

    await job.promote();
    await waitForMail(app, email);
    await expectEmptyQueue();
  });

  it('gives up at once when sending can never succeed', async () => {
    const email = createEmail();
    const send = failToSendOnce(new MailError('No such user', { permanent: true, code: 550 }));

    await postRegister(app, { email }).expect(HttpStatus.ACCEPTED);
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));

    await expectEmptyQueue();
    expect(getInbox(app).filter({ to: email })).toHaveLength(0);
  });

  const failToSendOnce = (error: Error) =>
    vi.spyOn(getInbox(app), 'send').mockRejectedValueOnce(error);

  /** Jobs contain links, so none may stay behind. */
  const expectEmptyQueue = () =>
    vi.waitFor(async () => expect(await mailQueue.getJobs()).toEqual([]));
});
