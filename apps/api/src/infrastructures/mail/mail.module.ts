import { join } from 'node:path';

import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FileTemplateEngine,
  MailModule as NestMailModule,
  type MailModuleOptions,
  SmtpTransport,
} from '@nestjs/mail';

import type { Env } from '@configs';

@Module({
  imports: [
    NestMailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: buildMailOptions,
    }),
  ],
})
export class MailModule {}

function buildMailOptions(config: ConfigService<Env, true>): MailModuleOptions {
  const transport = new SmtpTransport({
    url: config.get('SMTP_URL', { infer: true }),
  });

  const templates = new FileTemplateEngine({
    dir: join(import.meta.dirname, 'templates'),
    layout: 'layout',
  });

  return {
    transport,
    templates,
    from: config.get('MAIL_FROM', { infer: true }),
  };
}
