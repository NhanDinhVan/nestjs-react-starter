import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, type Type } from '@nestjs/common';
import { type Mailable, Mailer, MailError } from '@nestjs/mail';
import { type Job, UnrecoverableError } from 'bullmq';

import { QUEUE_NAME } from '@commons/enums';
import type { MailJobData } from '@commons/interfaces';
import * as authMails from './mails/auth/index.js';

const MAILS = new Map<string, Type<Mailable<never>>>(Object.entries({ ...authMails }));

@Processor(QUEUE_NAME.MAIL)
export class MailProcessor extends WorkerHost {
  private readonly logger = new Logger(MailProcessor.name);

  constructor(private readonly mailer: Mailer) {
    super();
  }

  async process(job: Job<MailJobData<never>>): Promise<void> {
    const mail = MAILS.get(job.name);

    if (!mail) {
      throw new UnrecoverableError(`There is no mail named ${job.name}`);
    }

    try {
      await this.mailer.send(mail, { ...job.data, retry: false });
    } catch (error) {
      throw this.isPermanent(error) ? new UnrecoverableError(error.message) : error;
    }
  }

  @OnWorkerEvent('failed')
  logFailure(job: Job<MailJobData>, error: Error): void {
    this.logger.error(`${job.name} failed, attempt ${job.attemptsMade}: ${error.message}`);
  }

  private isPermanent(error: unknown): error is MailError {
    return error instanceof MailError && error.permanent;
  }
}
