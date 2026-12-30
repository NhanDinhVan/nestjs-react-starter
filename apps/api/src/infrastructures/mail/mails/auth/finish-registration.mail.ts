import type { Mailable } from '@nestjs/mail';

import type { LinkMailData } from '@commons/interfaces';

export class FinishRegistrationMail implements Mailable<LinkMailData> {
  render({ url }: LinkMailData) {
    return {
      subject: 'Finish registering',
      template: 'auth/finish-registration',
      context: { url },
    };
  }
}
