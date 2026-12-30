import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerOptions } from '@nestjs/throttler';

import { emailSchema } from '@base/contracts';
import { LINK_LIMIT_PER_EMAIL, LINK_LIMIT_PER_IP, LOGIN_LIMIT } from '@commons/constants';

abstract class AuthLimitGuard extends ThrottlerGuard {
  protected abstract readonly limits: ThrottlerOptions[];

  override async onModuleInit(): Promise<void> {
    this.throttlers = this.limits;
    this.commonOptions = {
      // Guards run before validation. A request without a valid address is refused right after.
      skipIf: (context) => !this.findEmail(context.switchToHttp().getRequest()),
      // Without the route in the key, routes with the same guard share their counters.
      generateKey: (_context, tracker, limitName) => `${limitName}:${tracker}`,
    };
  }

  protected findEmail(request: { body?: { email?: unknown } }): string | undefined {
    return emailSchema.safeParse(request.body?.email).data;
  }
}

@Injectable()
export class LoginLimitGuard extends AuthLimitGuard {
  protected readonly limits: ThrottlerOptions[] = [
    {
      name: 'login',
      ...LOGIN_LIMIT,
      getTracker: async (request) => `${await this.getTracker(request)}:${this.findEmail(request)}`,
    },
  ];
}

@Injectable()
export class LinkLimitGuard extends AuthLimitGuard {
  // By IP address first, so a blocked sender cannot use up the limit of someone else's address.
  protected readonly limits: ThrottlerOptions[] = [
    {
      name: 'link-ip',
      ...LINK_LIMIT_PER_IP,
      getTracker: (request) => this.getTracker(request),
    },
    {
      name: 'link-email',
      ...LINK_LIMIT_PER_EMAIL,
      getTracker: (request) => String(this.findEmail(request)),
    },
  ];
}
