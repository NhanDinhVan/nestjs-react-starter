import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, type Type } from '@nestjs/common';
import type { Mailable } from '@nestjs/mail';
import type { Queue } from 'bullmq';

import { QUEUE_NAME } from '@commons/enums';
import type { MailJobData } from '@commons/interfaces';

@Injectable()
export class MailService {
  constructor(@InjectQueue(QUEUE_NAME.MAIL) private readonly mailQueue: Queue<MailJobData>) {}

  async send<Data>(mail: Type<Mailable<Data>>, job: MailJobData<Data>): Promise<void> {
    await this.mailQueue.add(mail.name, job);
  }
}
