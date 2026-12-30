import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';

import type { User } from '@database/entities/users';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    sessionExtra: { user: User };
  }
}

@Injectable()
export class SessionStrategy extends SessionCookieProvider<User> {
  constructor(registry: AuthenticationRegistry) {
    super();

    registry.registerProvider(this);
  }

  protected validate(session: SessionRecord): User | undefined {
    return session.extra?.user;
  }
}
