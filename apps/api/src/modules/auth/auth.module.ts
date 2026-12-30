import { Module } from '@nestjs/common';
import { AuthenticationModule, type AuthenticationModuleOptions } from '@nestjs/authentication';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  ERROR_MESSAGES,
  LINK_TTL,
  SESSION_ABSOLUTE_TTL,
  SESSION_IDLE_TTL,
} from '@commons/constants';
import { EmailTokenStore, SessionStore } from '@commons/stores';
import { SessionStrategy } from '@commons/strategies';
import type { Env } from '@configs';
import { EmailToken, Session } from '@database/entities/auth';
import { UsersModule } from '@modules/users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Session, EmailToken]),
    UsersModule,
    ThrottlerModule.forRoot({ throttlers: [], errorMessage: ERROR_MESSAGES.TOO_MANY_REQUESTS }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: buildAuthenticationOptions,
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, SessionStrategy, SessionStore, EmailTokenStore],
})
export class AuthModule {}

function buildAuthenticationOptions(config: ConfigService<Env, true>): AuthenticationModuleOptions {
  const webUrl = config.get('WEB_URL', { infer: true });
  const setPasswordUrl = new URL('/set-password', webUrl);

  return {
    session: { idleTtl: SESSION_IDLE_TTL, absoluteTtl: SESSION_ABSOLUTE_TTL },
    passwordReset: { url: setPasswordUrl.href, ttl: LINK_TTL },
  };
}
