import { Module } from '@nestjs/common';
import { AuthenticationModule, type AuthenticationModuleOptions } from '@nestjs/authentication';
import { ThrottlerModule, type ThrottlerModuleOptions } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  ERROR_MESSAGES,
  LINK_TTL,
  SESSION_ABSOLUTE_TTL,
  SESSION_IDLE_TTL,
} from '@commons/constants';
import { AuthLimitStore, EmailTokenStore, SessionStore } from '@commons/stores';
import { SessionStrategy } from '@commons/strategies';
import { configs } from '@configs';
import { EmailToken, Session } from '@database/entities/auth';
import { MailModule } from '@infrastructures/mail/mail.module.js';
import { RedisClient } from '@infrastructures/redis/redis.client.js';
import { RedisModule } from '@infrastructures/redis/redis.module.js';
import { UsersModule } from '@modules/users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Session, EmailToken]),
    UsersModule,
    MailModule,
    ThrottlerModule.forRootAsync({
      imports: [RedisModule],
      inject: [RedisClient],
      useFactory: buildThrottlerOptions,
    }),
    AuthenticationModule.forRoot(buildAuthenticationOptions()),
  ],
  controllers: [AuthController],
  providers: [AuthService, SessionStrategy, SessionStore, EmailTokenStore],
})
export class AuthModule {}

function buildThrottlerOptions(redisClient: RedisClient): ThrottlerModuleOptions {
  return {
    throttlers: [],
    errorMessage: ERROR_MESSAGES.TOO_MANY_REQUESTS,
    storage: new AuthLimitStore(redisClient),
  };
}

function buildAuthenticationOptions(): AuthenticationModuleOptions {
  const setPasswordUrl = new URL('/set-password', configs.WEB_URL);

  return {
    session: { idleTtl: SESSION_IDLE_TTL, absoluteTtl: SESSION_ABSOLUTE_TTL },
    passwordReset: { url: setPasswordUrl.href, ttl: LINK_TTL },
  };
}
