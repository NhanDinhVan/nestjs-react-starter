import { Module } from '@nestjs/common';

import { DatabaseModule } from '@database/database.module.js';
import { MailModule } from '@infrastructures/mail/mail.module.js';
import { AuthModule } from '@modules/auth/auth.module.js';
import { HealthModule } from '@modules/health/health.module.js';
import { UsersModule } from '@modules/users/users.module.js';

@Module({
  imports: [DatabaseModule, MailModule, AuthModule, HealthModule, UsersModule],
})
export class AppModule {}
