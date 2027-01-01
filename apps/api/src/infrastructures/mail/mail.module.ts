import { join } from 'node:path';

import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import {
  FileTemplateEngine,
  MailModule as NestMailModule,
  type MailModuleOptions,
  SmtpTransport,
} from '@nestjs/mail';

import { MAIL_RETRY } from '@commons/constants';
import { QUEUE_NAME } from '@commons/enums';
import { configs } from '@configs';
import { RedisModule } from '@infrastructures/redis/redis.module.js';
import { MailProcessor } from './mail.processor.js';
import { MailService } from './mail.service.js';

@Module({
  imports: [
    RedisModule,
    BullModule.registerQueue({
      name: QUEUE_NAME.MAIL,
      defaultJobOptions: {
        ...MAIL_RETRY,
        // Jobs contain links that let their holder choose a password, so none are kept.
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
    NestMailModule.forRoot(buildMailOptions()),
  ],
  providers: [MailService, MailProcessor],
  exports: [MailService],
})
export class MailModule {}

function buildMailOptions(): MailModuleOptions {
  const transport = new SmtpTransport({
    url: configs.SMTP_URL,
    startTls: configs.SMTP_START_TLS,
  });

  const templates = new FileTemplateEngine({
    dir: join(import.meta.dirname, 'templates'),
    layout: 'layout',
  });

  return {
    transport,
    templates,
    from: configs.MAIL_FROM,
  };
}
