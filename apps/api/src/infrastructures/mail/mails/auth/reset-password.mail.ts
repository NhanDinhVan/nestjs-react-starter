import type { Mailable } from '@nestjs/mail';

import type { LinkMailData } from '@commons/interfaces';

export class ResetPasswordMail implements Mailable<LinkMailData> {
  render({ url }: LinkMailData) {
    return {
      subject: 'Reset your password',
      template: 'auth/reset-password',
      context: { url },
    };
  }
}
