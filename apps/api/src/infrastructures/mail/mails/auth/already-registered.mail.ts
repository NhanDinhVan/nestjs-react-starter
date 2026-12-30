import type { Mailable } from '@nestjs/mail';

import type { LinkMailData } from '@commons/interfaces';

export class AlreadyRegisteredMail implements Mailable<LinkMailData> {
  render({ url }: LinkMailData) {
    return {
      subject: 'You are already registered',
      template: 'auth/already-registered',
      context: { url },
    };
  }
}
