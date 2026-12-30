import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { envSchema } from '@configs';
import { DatabaseModule } from '@database/database.module.js';
import { MailModule } from '@infrastructures/mail';
import { HealthModule } from '@modules/health';
import { UsersModule } from '@modules/users';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    DatabaseModule,
    MailModule,
    HealthModule,
    UsersModule,
  ],
})
export class AppModule {}
