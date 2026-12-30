import { join } from 'node:path';

import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileTemplateEngine, MailModule as NestMailModule, SmtpTransport } from '@nestjs/mail';

import type { Env } from '@configs';

/** Sends email over SMTP. Inject "Mailer" from @nestjs/mail and pass it a class from "mails/". */
@Module({
  imports: [
    NestMailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        transport: new SmtpTransport({ url: config.get('SMTP_URL', { infer: true }) }),
        from: config.get('MAIL_FROM', { infer: true }),
        templates: new FileTemplateEngine({
          dir: join(import.meta.dirname, 'templates'),
          layout: 'layout',
        }),
      }),
    }),
  ],
})
export class MailModule {}
